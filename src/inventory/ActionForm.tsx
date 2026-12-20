import { useId, useRef, useState } from "react";
import { actionStatus } from "../actions/proposal";
import type { Action } from "./VehicleList";

export function ActionForm({
	scope,
	saving,
	setSaving,
	onSaved,
}: {
	scope: { dealershipId: string; vehicleId: string };
	saving: boolean;
	setSaving: (value: boolean) => void;
	onSaved: (action: Action) => void;
}) {
	const errorId = useId();
	const inFlight = useRef(false);
	const [accessError, setAccessError] = useState(false);
	const [status, setStatus] = useState("");
	const [note, setNote] = useState("");
	const [error, setError] = useState("");
	const [saved, setSaved] = useState(false);
	const invalidStatus = !!error && !status;
	const invalidNote = !!error && !!status && !!note && !note.trim();
	async function save() {
		if (inFlight.current) return;
		setError("");
		setAccessError(false);
		if (!status) return setError("Choose an action status.");
		if (note && !note.trim())
			return setError("Enter a note or clear the field.");
		inFlight.current = true;
		setSaving(true);
		try {
			const response = await fetch("/api/v1/proposed-actions", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					...scope,
					status,
					note: note.trim() || undefined,
				}),
			});
			if (!response.ok) {
				setAccessError(response.status === 401 || response.status === 403);
				if (response.status >= 500) {
					setError(
						"Could not save the proposal. Check action history before trying again later.",
					);
					return;
				}
				if (response.status === 404) {
					setError(
						"Vehicle no longer available. Close this panel and refresh inventory.",
					);
					return;
				}
				setError(
					response.status === 401
						? "Session expired. Sign in again."
						: response.status === 403
							? "You no longer have access to this dealership."
							: "Could not save the proposal. Check your entries and try again.",
				);
				return;
			}
			onSaved(await response.json());
			setStatus("");
			setNote("");
			setSaved(true);
		} catch {
			setError("Save unconfirmed. Reopen action history before trying again.");
		} finally {
			inFlight.current = false;
			setSaving(false);
		}
	}
	return (
		<form
			className="rounded-lg border bg-background p-4"
			onChange={() => {
				setError("");
				setSaved(false);
			}}
			onSubmit={(event) => {
				event.preventDefault();
				setSaved(false);
				void save();
			}}
		>
			<h3 className="font-semibold">New proposed action</h3>
			<p className="mt-1 text-muted">
				This records a decision only. It does not change the vehicle or its
				price.
			</p>
			<fieldset
				disabled={saving}
				className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr]"
			>
				<label className="font-medium">
					Action status
					<select
						className="field"
						aria-required="true"
						aria-invalid={invalidStatus}
						aria-describedby={invalidStatus ? errorId : undefined}
						value={status}
						onChange={(e) => setStatus(e.target.value)}
					>
						<option value="">Choose status</option>
						{actionStatus.options.map((value) => (
							<option key={value} value={value}>
								{value[0].toUpperCase() + value.slice(1).replaceAll("_", " ")}
							</option>
						))}
					</select>
				</label>
				<label className="font-medium">
					Manager note (optional)
					<textarea
						rows={2}
						maxLength={1000}
						className="field"
						value={note}
						aria-invalid={invalidNote}
						aria-describedby={invalidNote ? errorId : undefined}
						onChange={(e) => setNote(e.target.value)}
					/>
				</label>
			</fieldset>
			<div className="mt-3 flex flex-wrap items-center gap-3">
				<button
					type="submit"
					disabled={saving}
					className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-60"
				>
					{saving ? "Recording…" : "Record proposal"}
				</button>
				{error && (
					<p id={errorId} role="alert" className="text-destructive">
						{error}
						{accessError && (
							<button
								type="button"
								className="ml-2 underline"
								onClick={() => window.location.reload()}
							>
								Refresh access
							</button>
						)}
					</p>
				)}
				{saved && <output className="text-success">Proposal recorded.</output>}
			</div>
		</form>
	);
}
