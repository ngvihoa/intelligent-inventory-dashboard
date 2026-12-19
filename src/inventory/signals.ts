const agingThreshold = 90;
const day = 86_400_000;

// Compare calendar dates at UTC midnight so DST cannot change the count.
export function businessDate(now: Date, timezone: string) {
	const today = new Intl.DateTimeFormat("sv-SE", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(now);
	const midnight = Date.parse(today);
	return {
		agingBefore: new Date(midnight - agingThreshold * day)
			.toISOString()
			.slice(0, 10),
		signals(stockedOn: string, hasPhotos: boolean) {
			const daysInStock = (midnight - Date.parse(stockedOn)) / day;
			return {
				daysInStock,
				aging:
					daysInStock > agingThreshold
						? { reason: `In stock ${daysInStock} days` }
						: null,
				missingPhotos: hasPhotos ? null : { reason: "No listing photos" },
			};
		},
	};
}
