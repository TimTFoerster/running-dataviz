import runsAnalysisJson from '#lib/assets/data/runs_analysis.json';
import { runTracks, halfMarathonTracks } from '#lib/runTracks.ts';

export const HALF_MARATHON_RUN_ID = '456577483505';

export interface SongPlay {
	track_id: string;
	track_name: string;
	artist: string;
	cover_url: string;
	genre: string | null;
	subgenre: string | null;
	skipped: boolean;
	start_ts: string;
	run_avg_pace_min_km: number | null;
	run_distance_m: number;
	run_avg_heart_rate: number;
	run_avg_cadence_spm: number;
	bpm: number | null;
	energy: number | null;
	valence: number | null;
	danceability: number | null;
}

interface Stats {
	avg_pace_min_km: number | null;
	distance_km: number;
	avg_heart_rate: number;
	avg_cadence_spm: number;
}

interface Lap extends Stats {
	lap: number;
	start_time: string;
	songs_in_lap: string[];
}

export interface RunAnalysis {
	run_id: string;
	start_time: string;
	summary: Stats;
	laps: Lap[];
	songs_played: SongPlay[];
}

export interface RunSummary {
	pace: number | null;
	distance: number;
	heartRate: number;
	cadence: number;
}

/** One tile in a RunsGrid: a run or a lap. */
export interface RunItem {
	id: string;
	label: string;
	svg: string;
	startTime: string;
	summary: RunSummary;
	songs: SongPlay[];
	hasMusic: boolean;
}

export const runsAnalysis = runsAnalysisJson as RunAnalysis[];

const toSummary = (stats: Stats): RunSummary => ({
	pace: stats.avg_pace_min_km,
	distance: stats.distance_km,
	heartRate: stats.avg_heart_rate,
	cadence: stats.avg_cadence_spm
});

const formatDate = (value: string) =>
	new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' }).format(
		new Date(value)
	);

const analysisByRunId = new Map(runsAnalysis.map((run) => [run.run_id, run]));

/** All Olympiapark runs, in track order. */
export const olympiaparkRuns: RunItem[] = runTracks.map(({ id, svg }) => {
	const analysis = analysisByRunId.get(id);
	if (!analysis) throw new Error(`Missing analysis data for run ${id}`);
	return {
		id,
		label: `Lauf am ${formatDate(analysis.start_time)}`,
		svg,
		startTime: analysis.start_time,
		summary: toSummary(analysis.summary),
		songs: analysis.songs_played,
		hasMusic: analysis.songs_played.length > 0
	};
});

const halfMarathonAnalysis = analysisByRunId.get(HALF_MARATHON_RUN_ID);
if (!halfMarathonAnalysis) {
	throw new Error(`Missing analysis data for half-marathon run ${HALF_MARATHON_RUN_ID}`);
}

/** The half marathon as a whole (start time and all songs). */
export const halfMarathon = {
	startTime: halfMarathonAnalysis.start_time,
	songs: halfMarathonAnalysis.songs_played
};

/** The half marathon's laps, one tile each. */
export const halfMarathonLaps: RunItem[] = halfMarathonTracks.map(({ id, svg }) => {
	const lapNumber = Number(id.match(/\d+$/)?.[0]);
	const lap = halfMarathonAnalysis.laps.find((item) => item.lap === lapNumber);
	if (!lapNumber || !lap) throw new Error(`Missing analysis data for ${id}`);

	const lapSongNames = new Set(lap.songs_in_lap);
	return {
		id,
		label: `Halbmarathon, Runde ${lapNumber}`,
		svg,
		startTime: lap.start_time,
		summary: toSummary(lap),
		songs: halfMarathonAnalysis.songs_played.filter((song) => lapSongNames.has(song.track_name)),
		hasMusic: lap.songs_in_lap.length > 0
	};
});

export const runCount = runsAnalysis.length;

export const totalDistanceKm = runsAnalysis.reduce(
	(total, run) => total + run.summary.distance_km,
	0
);
