import {
	DeleteObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { checkKey, digest, localStorage, type Storage } from "./storage";

export function storageFromEnv(env: NodeJS.ProcessEnv = process.env): Storage {
	if (!env.MEDIA_STORAGE || env.MEDIA_STORAGE === "local")
		return localStorage();
	const {
		R2_ACCOUNT_ID: account,
		R2_ACCESS_KEY_ID: accessKeyId,
		R2_SECRET_ACCESS_KEY: secretAccessKey,
	} = env;
	if (
		env.MEDIA_STORAGE !== "r2" ||
		!account ||
		!/^[a-f0-9]{32}$/.test(account) ||
		!accessKeyId ||
		!secretAccessKey
	)
		throw Error("Invalid media storage configuration");
	const client = new S3Client({
		region: "auto",
		endpoint: `https://${account}.r2.cloudflarestorage.com`,
		credentials: { accessKeyId, secretAccessKey },
		requestChecksumCalculation: "WHEN_REQUIRED",
	});
	const object = (key: string) => ({
		Bucket: "keyloop-inventory",
		Key: checkKey(key),
	});
	return {
		async put(key, bytes) {
			const params = object(key);
			const hash = digest(bytes);
			const head = await client
				.send(new HeadObjectCommand(params))
				.catch((e) => {
					if (e.$metadata?.httpStatusCode !== 404) throw e;
				});
			if (
				head?.Metadata?.sha256 === hash &&
				head.ContentLength === bytes.length
			)
				return;
			await client.send(
				new PutObjectCommand({
					...params,
					Body: bytes,
					ContentType: "image/webp",
					Metadata: { sha256: hash },
				}),
			);
			const stored = await client.send(new GetObjectCommand(params));
			if (
				!stored.Body ||
				digest(Buffer.from(await stored.Body.transformToByteArray())) !== hash
			)
				throw Error("R2 verification failed");
		},
		async remove(key) {
			await client.send(new DeleteObjectCommand(object(key)));
		},
		async view(key) {
			return {
				url: await getSignedUrl(client, new GetObjectCommand(object(key)), {
					expiresIn: 300,
				}),
			};
		},
	};
}
