declare module 'virtual:song-timelines' {
	const timelines: Record<string, { pace: number[]; heartRate: number[]; cadence: number[] }>;
	export default timelines;
}
