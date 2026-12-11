import runsAnalysisJson from '#lib/assets/data/runs_analysis.json';
import { runTracks, halfMarathonTracks } from '#lib/runTracks.ts';
import { getRange } from '#lib/metrics.ts';
import { isSkipped } from '#lib/skips.js';

export const HALF_MARATHON_RUN_ID = '456577483505';
/** Official finishing time of the half marathon. */
export const HALF_MARATHON_TIME = '1:56:20';

export interface SongPlay {
	track_id: string;
	track_name: string;
	artist: string;
	cover_url: string;
	genre: string | null;
	subgenre: string | null;
	/** Spotify's flag in the JSON; in `runsAnalysis`, skipped within the first minute. */
	skipped: boolean;
	/** How long the play lasted in total (also before or after the run), in ms. */
	ms_played_total: number | null;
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
	/** Elapsed time, in seconds. */
	duration_s: number;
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
	/** Elapsed time, in seconds. */
	duration: number;
	label: string;
	svg: string;
	startTime: string;
	summary: RunSummary;
	songs: SongPlay[];
	hasMusic: boolean;
}

/** The runs, with `skipped` meaning skipped within the first minute (see skips.js). */
export const runsAnalysis = (runsAnalysisJson as RunAnalysis[]).map((run) => ({
	...run,
	songs_played: run.songs_played.map((song) => ({
		...song,
		skipped: isSkipped(song.skipped, song.ms_played_total)
	}))
}));

/** Fastest and slowest pace (min/km) I ran to any song, over all runs. */
export const songPaceRange = getRange(
	runsAnalysis.flatMap((run) => run.songs_played.map((song) => song.run_avg_pace_min_km))
);

const toSummary = (stats: Stats): RunSummary => ({
	pace: stats.avg_pace_min_km,
	distance: stats.distance_km,
	heartRate: stats.avg_heart_rate,
	cadence: stats.avg_cadence_spm
});

/** A duration in seconds as "h:mm:ss", or "m:ss" under an hour. */
export function formatDuration(seconds: number) {
	const total = Math.round(seconds);
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const secs = String(total % 60).padStart(2, '0');
	return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`;
}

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
		duration: analysis.summary.duration_s,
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
	// The official finishing time, not the watch's, so it matches HALF_MARATHON_TIME everywhere.
	duration: HALF_MARATHON_TIME.split(':').reduce((total, part) => total * 60 + Number(part), 0),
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
		duration: lap.duration_s,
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

/** A distance reached on a run, shown as a badge on the run's tile. */
export interface RunMilestone {
	key: string;
	/** Metric whose icon and color the badge uses. */
	metric: 'distance';
	/** Short badge text. */
	label: string;
	/** Full text for screen readers and the tooltip. */
	description: string;
}

/** Distances (km) that earn a badge; a run gets only the longest one it passed. */
const MILESTONE_DISTANCES = [15, 10];

/** Badges for Olympiapark runs over 10 km or 15 km. */
export const olympiaparkMilestones: Record<string, RunMilestone[]> = Object.fromEntries(
	olympiaparkRuns.flatMap((run) => {
		const km = MILESTONE_DISTANCES.find((distance) => run.summary.distance >= distance);
		if (km === undefined) return [];
		const milestone: RunMilestone = {
			key: `distance-${km}`,
			metric: 'distance',
			label: `${km} km+`,
			description: `Lauf über ${km} km`
		};
		return [[run.id, [milestone]]];
	})
);
