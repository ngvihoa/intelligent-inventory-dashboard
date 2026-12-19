import { createHash } from "node:crypto";
import { authPool, reserveOtpSend } from "@inventory/database";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins/email-otp";
import { z } from "zod";
import { smtpDelivery } from "./smtp.server";

const sendLimit = { max: 3, windowSeconds: 60 };
export function createManagerService(deliver = smtpDelivery()) {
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

	return {
		origin,
		async getManager(headers: Headers) {
			const session = await auth.api.getSession({ headers });
			return session ? { id: session.user.id, name: session.user.name } : null;
		},
		async send(email: string, headers: Headers) {
			const hash = createHash("sha256").update(email).digest("hex");
			if (!(await reserveOtpSend(hash, sendLimit))) return false;
			await auth.api.sendVerificationOTP({
				body: { email, type: "sign-in" },
				headers,
			});
			return true;
		},
		verify(email: string, code: string, headers: Headers) {
			return auth.api.signInEmailOTP({
				body: { email, otp: code },
				headers,
				asResponse: true,
			});
		},
		logout(headers: Headers) {
			return auth.api.signOut({ headers, asResponse: true });
		},
	};
}
let instance: ReturnType<typeof createManagerService> | undefined;
export function managerService() {
	instance ??= createManagerService();
	return instance;
}
