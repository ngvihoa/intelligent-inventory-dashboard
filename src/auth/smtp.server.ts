import { createTransport } from "nodemailer";
import { z } from "zod";
export function smtpDelivery() {
	const smtp = createTransport({
		host: process.env.SMTP_HOST ?? "127.0.0.1",
		port: z.coerce
			.number()
			.int()
			.min(1)
			.max(65535)
			.parse(process.env.SMTP_PORT || 1025),
		connectionTimeout: 5000,
		greetingTimeout: 5000,
		socketTimeout: 10000,
	});
	return async function sendCode(email: string, code: string) {
		await smtp.sendMail({
			from: "Inventory <inventory@example.test>",
			to: email,
			subject: "Manager sign-in code",
			text: `Your sign-in code is ${code}. It expires in five minutes.`,
		});
	};
}
