import { createHash, randomUUID } from "node:crypto";
import { authPool, reserveOtpSend } from "@inventory/database";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins/email-otp";
import { createTransport } from "nodemailer";
import { z } from "zod";

const smtp = createTransport({
	host: process.env.SMTP_HOST ?? "127.0.0.1",
	port: Number(process.env.SMTP_PORT ?? 1025),
	connectionTimeout: 5000,
});
async function sendCode(email: string, code: string) {
	await smtp.sendMail({
		from: "Inventory <inventory@example.test>",
		to: email,
		subject: "Manager sign-in code",
		text: `Your sign-in code is ${code}. It expires in five minutes.`,
	});
}

const email = z.string().trim().toLowerCase().max(320).pipe(z.email());
const input = z.discriminatedUnion("action", [
	z.strictObject({ action: z.literal("send"), email }),
	z.strictObject({
		action: z.literal("verify"),
		email,
		code: z
			.string()
			.trim()
			.regex(/^\d{6}$/),
	}),
	z.strictObject({ action: z.literal("logout") }),
]);

export function managerAuth(deliver = sendCode) {
	const origin = new URL(z.url().parse(process.env.BETTER_AUTH_URL)).origin;
	const auth = betterAuth({
		baseURL: origin,
		secret: z.string().min(32).parse(process.env.BETTER_AUTH_SECRET),
		database: authPool,
		account: { modelName: "auth_accounts" },
		logger: { disabled: true },
		user: {
			modelName: "auth_users",
			fields: {
				emailVerified: "email_verified",
				createdAt: "created_at",
				updatedAt: "updated_at",
			},
		},
		session: {
			modelName: "auth_sessions",
			expiresIn: 28800,
			disableSessionRefresh: true,
		},
		verification: { modelName: "auth_verifications" },
		plugins: [
			emailOTP({
				disableSignUp: true,
				storeOTP: "hashed",
				expiresIn: 300,
				allowedAttempts: 3,
				async sendVerificationOTP({ email, otp }, context) {
					try {
						await deliver(email, otp);
					} catch {
						console.error({
							event: "auth.delivery_failed",
							requestId: context?.headers?.get("x-request-id"),
						});
					}
				},
			}),
		],
	});
	return async (request: Request) => {
		const requestId = randomUUID();
		const headers = new Headers({
			"cache-control": "no-store",
			"x-request-id": requestId,
		});
		const reply = (body: object, status = 200) =>
			Response.json(body, { status, headers });
		const unavailable = () => reply({ error: "unavailable" }, 503);
		try {
			if (request.method === "GET") {
				const session = await auth.api.getSession({ headers: request.headers });
				return reply({
					manager: session
						? { id: session.user.id, name: session.user.name }
						: null,
				});
			}
			if (request.headers.get("origin") !== origin)
				return reply({ error: "forbidden" }, 403);
			const parsed = input.safeParse(await request.json().catch(() => null));
			if (!parsed.success) return reply({ error: "invalid_input" }, 400);
			const data = parsed.data;
			const incoming = new Headers(request.headers);
			incoming.set("x-request-id", requestId);
			if (data.action === "send") {
				if (
					!(await reserveOtpSend(
						createHash("sha256").update(data.email).digest("hex"),
					))
				)
					return reply({ error: "rate_limited" }, 429);
				await auth.api.sendVerificationOTP({
					body: { email: data.email, type: "sign-in" },
					headers: incoming,
				});
				return reply({ ok: true });
			}
			const result =
				data.action === "logout"
					? await auth.api.signOut({ headers: incoming, asResponse: true })
					: await auth.api.signInEmailOTP({
							body: { email: data.email, otp: data.code },
							headers: incoming,
							asResponse: true,
						});
			if (result.status >= 500) return unavailable();
			if (!result.ok) return reply({ error: "invalid_code" }, 401);
			for (const cookie of result.headers.getSetCookie())
				headers.append("set-cookie", cookie);
			return reply({ ok: true });
		} catch {
			console.error({ event: "auth.request_failed", requestId });
			return unavailable();
		}
	};
}
