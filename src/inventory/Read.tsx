import { useEffect, useState } from "react";
export function useRead<T>(path: string) {
	const [attempt, retry] = useState(0);
	const [result, setResult] = useState<{
		path: string;
		attempt: number;
		data?: T;
		error?: number;
	}>();
	useEffect(() => {
		const controller = new AbortController();
		setResult(undefined);
		async function read() {
			try {
				const response = await fetch(`/api/v1/${path}`, {
					signal: controller.signal,
				});
				const payload = response.ok
					? { data: await response.json() }
					: { error: response.status };
				if (!controller.signal.aborted)
					setResult({ path, attempt, ...payload });
			} catch {
				if (!controller.signal.aborted)
					setResult({ path, attempt, error: 500 });
			}
		}
		void read();
		return () => controller.abort();
	}, [path, attempt]);
	const current =
		result?.path === path && result.attempt === attempt ? result : undefined;
	return {
		data: current?.data,
		error: current?.error,
		retry: () => retry((n) => n + 1),
	};
}

export function Failure({
	error,
	retry,
}: {
	error: number;
	retry: () => void;
}) {
	const access = error === 401 || error === 403;
	return (
		<div role="alert" className="my-6 text-destructive">
			{error === 401
				? "Your session expired. Sign in again."
				: error === 403
					? "Dealership access is no longer available."
					: "Unable to load data."}
			<button
				className="ml-3 underline"
				type="button"
				onClick={access ? () => window.location.reload() : retry}
			>
				{access ? "Refresh access" : "Retry"}
			</button>
		</div>
	);
}
