declare module 'virtual:song-timelines' {
	const timelines: Record<
		string,
		{
			pace: number[];
			/** Usual pace at the spots where the song played; null where I've rarely run. */
			usualPace: number[] | null;
			heartRate: number[];
			cadence: number[];
			/** Location-corrected pace change from a song's first to its last 10 s, in s/km (see vite/songTimelines.js). */
			paceChange: { delta: number; count: number } | null;
		}
	>;
	export default timelines;
}
