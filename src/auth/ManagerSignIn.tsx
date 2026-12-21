import { BookOpen, CarFront, CircleUserRound, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { InventoryDashboard } from "../inventory/InventoryDashboard";

async function session() {
	const response = await fetch("/api/auth");
	if (!response.ok) throw Error();
	return (await response.json()).manager?.name as string | undefined;
}

export function ManagerSignIn() {
	const [manager, setManager] = useState<string | null>();
	const [email, setEmail] = useState("");
	const [busy, setBusy] = useState(true);
	const [error, setError] = useState("");
	const unavailable = "Sign-in is unavailable. Please try again.";
	useEffect(() => {
		session()
			.then((name) => setManager(name ?? null))
			.catch(() => {
				setManager(null);
				setError(unavailable);
			})
			.finally(() => setBusy(false));
	}, []);

	async function submit(form: FormData) {
		setBusy(true);
		setError("");
		try {
			const action = manager ? "logout" : email ? "verify" : "send";
			const address = String(form.get("email") ?? "").trim();
			const response = await fetch("/api/auth", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(
					manager
						? { action }
						: email
							? { action, email, code: String(form.get("code") ?? "").trim() }
							: { action, email: address },
				),
			});
			if (!response.ok) {
				setError(
					response.status === 400
						? email
							? "Enter a six-digit code."
							: "Enter a valid work email address."
						: response.status === 429
							? "Too many requests. Wait a minute and try again."
							: response.status === 401
								? "Invalid or expired code. Try again or request a new code."
								: unavailable,
				);
				return;
			}
			if (action === "send") setEmail(address);
			else {
				setEmail("");
				setManager(action === "logout" ? null : ((await session()) ?? null));
			}
		} catch {
			setError(unavailable);
		} finally {
			setBusy(false);
		}
	}

	if (manager === undefined) return <output>Checking session…</output>;
	return (
		<>
			<header className="topbar">
				<div className="shell flex items-center justify-between gap-3">
					<h1 className="flex items-center gap-2 font-semibold tracking-tight">
						<CarFront size={26} />
						Inventory<span className="hidden sm:inline">Dashboard</span>
					</h1>
					<div className="flex items-center gap-4">
						<a
							href="/api/v1/docs"
							className="flex items-center gap-2 text-sm"
							aria-label="API docs"
						>
							<BookOpen size={17} />
							<span className="hidden sm:inline">API docs</span>
						</a>
						{manager && (
							<form
								onSubmit={(event) => {
									event.preventDefault();
									void submit(new FormData(event.currentTarget));
								}}
								className="flex items-center gap-4 border-l border-white/25 pl-4 text-sm"
							>
								<span className="hidden items-center gap-2 sm:flex">
									<CircleUserRound size={19} />
									{manager}
								</span>
								<button
									type="submit"
									disabled={busy}
									className="flex items-center gap-2"
								>
									<LogOut size={16} />
									Sign out
								</button>
							</form>
						)}
					</div>
				</div>
			</header>
			{manager && error && (
				<p role="alert" className="shell text-destructive">
					{error}
				</p>
			)}
			{!manager && (
				<form
					className="mx-auto mt-16 max-w-md space-y-4 rounded-xl border bg-surface p-7 shadow-sm"
					onSubmit={(event) => {
						event.preventDefault();
						void submit(new FormData(event.currentTarget));
					}}
				>
					<h2 className="text-lg font-semibold">Manager sign-in</h2>
					{email ? (
						<>
							<p>
								If {email} is registered, check your inbox for a code. It
								expires in five minutes.
							</p>
							<label className="block">
								Six-digit code
								<input
									key="code"
									className="field"
									name="code"
									autoComplete="one-time-code"
									inputMode="numeric"
									pattern="[0-9]{6}"
									title="Enter six digits"
									onInput={(event) => {
										event.currentTarget.value =
											event.currentTarget.value.trim();
									}}
									required
								/>
							</label>
						</>
					) : (
						<label className="block">
							Work email
							<input
								key="email"
								className="field"
								type="email"
								name="email"
								autoComplete="email"
								required
							/>
						</label>
					)}
					{error && (
						<p className="text-destructive" role="alert">
							{error}
						</p>
					)}
					<button
						className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-60"
						disabled={busy}
						type="submit"
					>
						{busy ? "Please wait…" : email ? "Sign in" : "Send code"}
					</button>
					{email && (
						<button
							type="button"
							disabled={busy}
							className="ml-4 underline"
							onClick={() => {
								setEmail("");
								setError("");
							}}
						>
							Request another code
						</button>
					)}
				</form>
			)}
			{manager && (
				<div className="shell">
					<InventoryDashboard />
				</div>
			)}
		</>
	);
}
