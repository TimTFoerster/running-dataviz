declare module 'virtual:run-fatigue' {
	/** One group of samples (a tenth of the runs, or a genre) as a density over the metric's domain. */
	interface FatigueRow {
		/** E.g. "0–10 %" or "Metal". */
		label: string;
		count: number;
		median: number | null;
		/** Density every `step` across `domain` (empty without samples). */
		density: number[];
	}
	const fatigue: {
		runCount: number;
		metrics: Record<
			'heartRate' | 'cadence' | 'pace',
			{
				domain: [number, number];
				step: number;
				/** Median of all samples. */
				median: number;
				/** Per tenth of the run's distance, start first. */
				deciles: FatigueRow[];
				/** Per genre playing, most played first, then "Other". */
				genres: FatigueRow[];
			}
		>;
	};
	export default fatigue;
}
