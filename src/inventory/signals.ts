const agingThreshold = 90;
const day = 86_400_000;

// Compare calendar dates at UTC midnight so DST cannot change the count.
export function businessDate(now: Date, timezone: string) {
	const calendar = new Intl.DateTimeFormat("sv-SE", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	});
	const midnight = Date.parse(calendar.format(now));
	return {
		agingBefore: new Date(midnight - agingThreshold * day)
			.toISOString()
			.slice(0, 10),
		signals(
			stockedOn: string,
			hasPhotos: boolean,
			soldAt: Date | null = null,
			sold = soldAt !== null,
		) {
			// Legacy sold rows may predate sale timestamps. Their final age is unknown.
			if (sold && !soldAt)
				return { daysInStock: null, aging: null, missingPhotos: null };
			const end = soldAt ? Date.parse(calendar.format(soldAt)) : midnight;
			const daysInStock = (end - Date.parse(stockedOn)) / day;
			return {
				daysInStock,
				aging:
					!soldAt && daysInStock > agingThreshold
						? { reason: `In stock ${daysInStock} days` }
						: null,
				missingPhotos:
					soldAt || hasPhotos ? null : { reason: "No listing photos" },
			};
		},
	};
}
