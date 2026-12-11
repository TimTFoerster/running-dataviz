declare module 'virtual:song-timelines' {
	const timelines: Record<
		string,
		{
			pace: number[];
			/** Usual pace at the spots where the song played; null where I've rarely run. */
			usualPace: number[] | null;
			/** Pace over the same plays as `usualPace` and `paceVsUsual`; null without a comparison. */
			comparedPace: number[] | null;
			heartRate: number[];
			cadence: number[];
			/** Pace during the song minus my usual pace at the same spots, in s/km, over completed plays (see vite/songTimelines.js). */
			paceVsUsual: { delta: number; count: number } | null;
		}
	>;
	export default timelines;
}
