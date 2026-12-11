import { getRange } from '#lib/metrics.ts';
import { descending, group, mean, rollup, sum } from 'd3';
import songTimelines from 'virtual:song-timelines';
import { shortSubgenre } from '#lib/genres.ts';
import { runsAnalysis, HALF_MARATHON_RUN_ID, type SongPlay } from '#lib/runs.ts';

/** One play of a song: where and when, and how fast I ran to it. */
export interface SongContext {
	runId: string;
	location: string;
	activity: string;
	startTime: string;
	/** My average pace during the play, in min/km. */
	pace: number | null;
	skipped: boolean;
}

/** Metric values over the course of a song, sampled at equal steps, averaged over its plays. */
export interface SongTimeline {
	pace: number[];
	/** My usual pace at the same spots (from other runs there); null if rarely run there. */
	usualPace: number[] | null;
	/** My pace over the plays compared with `usualPace` (see `SongItem.paceVsUsual`). */
	comparedPace: number[] | null;
	heartRate: number[];
	cadence: number[];
}

/** One song with everything the song grids and details need. */
export interface SongItem {
	id: string;
	label: string;
	artist: string;
	genre: string;
	/** Main genre only (no subgenre), e.g. "Rock"; null if unknown. */
	mainGenre: string | null;
	/** Short subgenre name without the main genre, e.g. "Alternative" (see shortSubgenre). */
	subgenre: string | null;
	image: string;
	/** Completed (not skipped) plays. */
	playCount: number;
	runCount: number;
	/** Every play, skipped ones included, in the order played. */
	contexts: SongContext[];
	/** Averages over all plays of the song. */
	summary: {
		pace: number | null;
		distance: number;
		heartRate: number;
		cadence: number;
		/** Tempo of the song itself. */
		bpm: number | null;
		/** 0 to 1: how positive the song sounds. */
		valence: number | null;
		/** 0 to 1: how well it suits dancing. */
		danceability: number | null;
		/** Energy of the song itself, 0 to 1. */
		energy: number | null;
	};
	/** Song pace vs. the song played right before it, over completed plays. */
	comparison: {
		count: number;
		pace: number | null;
		previousPace: number | null;
		/** Seconds per km; negative means faster than during the previous song. */
		paceDelta: number | null;
	};
	timeline: SongTimeline | null;
	/**
	 * Pace during a song minus my usual pace at the same spots (so terrain cancels out),
	 * in s/km (negative = faster than usual), averaged over completed plays, first and last songs of a run included:
	 * warm-ups and cool-downs usually happen at the same spots, so the comparison factors them out.
	 */
	paceVsUsual: { delta: number; count: number } | null;
	/**
	 * The song's beat as steps per minute: its BPM, halved or doubled when that is closer to my
	 * cadence (running at 170 steps to an 85 BPM song is still on the beat); null without BPM.
	 */
	stepTempo: number | null;
	/**
	 * How closely my cadence followed the beat: average distance between cadence and
	 * `stepTempo` over the song, in steps per minute (0 = every step on the beat);
	 * null without BPM or timeline.
	 */
	cadenceVsBpm: number | null;
	/**
	 * The same for my heart rate: average distance between heart rate and the BPM (halved or
	 * doubled if closer to my heart rate), in beats per minute; null without BPM or timeline.
	 */
	heartRateVsBpm: number | null;
}

/** Ways a step can fall on the beat: one step per two beats, per beat, or two per beat. */
const STEPS_PER_BEAT = [0.5, 1, 2];

/** The BPM, scaled by STEPS_PER_BEAT to the value closest to the cadence. */
function toStepTempo(bpm: number, cadence: number) {
	return STEPS_PER_BEAT.map((factor) => bpm * factor).reduce((best, tempo) =>
		Math.abs(tempo - cadence) < Math.abs(best - cadence) ? tempo : best
	);
}

/** What a song's beat is compared with on a tile: my steps or my heart beats per minute. */
export type BeatMetric = 'cadence' | 'heartRate';

/**
 * The song's BPM, halved or doubled to the value closest to my average cadence or heart rate
 * while it played; null without BPM.
 */
export function beatTempo(song: SongItem, of: BeatMetric): number | null {
	if (of === 'cadence') return song.stepTempo;
	const { bpm, heartRate } = song.summary;
	return bpm === null || !heartRate ? null : toStepTempo(bpm, heartRate);
}

interface Play extends SongPlay {
	run_id: string;
	previousSongPace: number | null;
}

const MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM = 70;
const MAX_AVERAGE_PACE_MIN_KM = 6.5;

/** Mean of the selected values (missing ones ignored); null if there are none. */
const average = (plays: Play[], select: (play: Play) => number | null) =>
	mean(plays, select) ?? null;

const capitalizeWords = (value: string) =>
	value.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());

const formatGenre = (genre: string | null, subgenre: string | null) =>
	[genre, subgenre]
		.filter((value): value is string => Boolean(value))
		.map(capitalizeWords)
		.join(' / ');

function toContext(play: Play): SongContext {
	const isHalfMarathon = play.run_id === HALF_MARATHON_RUN_ID;
	return {
		runId: play.run_id,
		location: isHalfMarathon ? 'Englischer Garten' : 'Olympiapark',
		activity: isHalfMarathon ? 'Halbmarathon' : 'Training',
		startTime: play.start_ts,
		pace: typeof play.run_avg_pace_min_km === 'number' ? play.run_avg_pace_min_km : null,
		skipped: play.skipped
	};
}

/** Every play of every run, each with the pace of the song played right before it. */
function collectPlays(): Play[] {
	return runsAnalysis.flatMap((run) => {
		const seenInRun = new Set<string>();
		return run.songs_played.flatMap((song, index) => {
			// The half marathon repeats songs across laps: count each song only once there.
			if (run.run_id === HALF_MARATHON_RUN_ID && seenInRun.has(song.track_id)) return [];
			seenInRun.add(song.track_id);
			const previousSongPace = run.songs_played[index - 1]?.run_avg_pace_min_km ?? null;
			return [{ ...song, run_id: run.run_id, previousSongPace }];
		});
	});
}

function toSongItem(id: string, plays: Play[]): SongItem {
	const [firstPlay] = plays;
	const completedPlays = plays.filter((play) => !play.skipped);
	const comparedPlays = completedPlays.filter(
		(play) =>
			typeof play.run_avg_pace_min_km === 'number' && typeof play.previousSongPace === 'number'
	);
	const comparedPace = average(comparedPlays, (play) => play.run_avg_pace_min_km);
	const previousPace = average(comparedPlays, (play) => play.previousSongPace);
	const bpm = average(plays, (play) => play.bpm);
	const cadenceTimeline = songTimelines[id]?.cadence;
	const cadence = average(plays, (play) => play.run_avg_cadence_spm);
	const stepTempo = bpm !== null && cadence !== null ? toStepTempo(bpm, cadence) : null;
	const heartRateTimeline = songTimelines[id]?.heartRate;
	const heartRate = average(plays, (play) => play.run_avg_heart_rate);
	const heartTempo = bpm !== null && heartRate ? toStepTempo(bpm, heartRate) : null;

	return {
		id,
		label: firstPlay.track_name,
		artist: firstPlay.artist,
		genre: formatGenre(firstPlay.genre, firstPlay.subgenre),
		mainGenre: firstPlay.genre ? capitalizeWords(firstPlay.genre) : null,
		subgenre: shortSubgenre(firstPlay.genre, firstPlay.subgenre),
		image: firstPlay.cover_url,
		playCount: completedPlays.length,
		runCount: new Set(completedPlays.map((play) => play.run_id)).size,
		// Skipped plays too, so a song opened from a run's song list always finds its play there.
		contexts: plays.map(toContext),
		summary: {
			pace: average(plays, (play) => play.run_avg_pace_min_km),
			distance: (average(plays, (play) => play.run_distance_m) ?? 0) / 1000,
			heartRate: average(plays, (play) => play.run_avg_heart_rate) ?? 0,
			cadence: cadence ?? 0,
			bpm,
			energy: average(plays, (play) => play.energy),
			valence: average(plays, (play) => play.valence),
			danceability: average(plays, (play) => play.danceability)
		},
		comparison: {
			count: comparedPlays.length,
			pace: comparedPace,
			previousPace,
			paceDelta:
				comparedPace !== null && previousPace !== null
					? Math.round(comparedPace * 60) - Math.round(previousPace * 60)
					: null
		},
		timeline: songTimelines[id]
			? {
					pace: songTimelines[id].pace,
					usualPace: songTimelines[id].usualPace,
					comparedPace: songTimelines[id].comparedPace,
					heartRate: songTimelines[id].heartRate,
					cadence: songTimelines[id].cadence
				}
			: null,
		paceVsUsual: songTimelines[id]?.paceVsUsual ?? null,
		stepTempo,
		cadenceVsBpm:
			stepTempo !== null && cadenceTimeline
				? (mean(cadenceTimeline, (value) => Math.abs(value - stepTempo)) ?? null)
				: null,
		heartRateVsBpm:
			heartTempo !== null && heartRateTimeline
				? (mean(heartRateTimeline, (value) => Math.abs(value - heartTempo)) ?? null)
				: null
	};
}

/** Every song heard during a run, including ones that were only skipped. */
export const allSongs: SongItem[] = Array.from(
	group(collectPlays(), (play) => play.track_id),
	([id, plays]) => toSongItem(id, plays)
);

export const songsById = new Map(allSongs.map((song) => [song.id, song]));

/**
 * BPM scale of the audio-feature tiles, over all played songs rather than the shown ones, so a
 * bar has the same height in every grid (a top-6 grid and the full grid alike).
 */
export const songBpmRange = getRange(
	allSongs.flatMap((song) => (song.playCount > 0 ? (song.summary.bpm ?? []) : []))
);

/**
 * Songs listened to with a known energy and pace (the song-energy diagram's dots),
 * most energetic first.
 */
export const songsByEnergy = allSongs
	.filter(
		(song) => song.playCount > 0 && song.summary.energy !== null && song.summary.pace !== null
	)
	.sort(
		(songA, songB) =>
			descending(songA.summary.energy!, songB.summary.energy!) ||
			songA.label.localeCompare(songB.label)
	);

/** Named song selections for SongsGrid. */
export const SONG_FILTERS = {
	/** Songs that were listened to (not only skipped) at least once. */
	played: (song: SongItem) => song.playCount > 0,
	/** Songs during which the pace improved compared to the song before. */
	paceImprovement: ({ playCount, comparison }: SongItem) =>
		playCount > 0 &&
		comparison.count > 0 &&
		comparison.paceDelta !== null &&
		comparison.pace !== null &&
		comparison.pace < MAX_AVERAGE_PACE_MIN_KM &&
		comparison.paceDelta < 0 &&
		comparison.paceDelta >= -MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM,
	/** Songs I can compare with my usual pace at the same spots. */
	paceVsUsual: ({ paceVsUsual }: SongItem) => paceVsUsual !== null,
	/** Songs during which I ran faster than usual at the same spots. */
	paceIncrease: ({ paceVsUsual }: SongItem) => paceVsUsual !== null && paceVsUsual.delta < 0,
	/** Songs during which I ran slower than usual at the same spots. */
	paceDecrease: ({ paceVsUsual }: SongItem) => paceVsUsual !== null && paceVsUsual.delta > 0,
	/** Songs with a BPM to compare my cadence with. */
	cadenceVsBpm: ({ playCount, cadenceVsBpm }: SongItem) => playCount > 0 && cadenceVsBpm !== null,
	/** Songs with a BPM to compare my heart rate with. */
	heartRateVsBpm: ({ playCount, heartRateVsBpm }: SongItem) =>
		playCount > 0 && heartRateVsBpm !== null
} satisfies Record<string, (song: SongItem) => boolean>;

export type SongFilter = keyof typeof SONG_FILTERS;

export interface GenreCount {
	label: string;
	count: number;
	/**
	 * What the count is made of: the most played subgenres, then the rest as one entry
	 * labelled `restLabel`. For "Other", these are the genres summed up in it.
	 */
	parts: { label: string; count: number; isRest?: boolean }[];
	/** The genre's songs, most played first. */
	songs: SongItem[];
	/** Average pace while its songs played (min/km), weighted by plays; null if unknown. */
	pace: number | null;
	/**
	 * How much faster (negative) or slower than usual at the same spots I ran to its songs,
	 * in s/km, averaged over the counted plays (see `SongItem.paceVsUsual`); null if none.
	 */
	paceVsUsual: { delta: number; count: number } | null;
}

export type GenreSortKey = 'count' | 'pace' | 'paceVsUsual';

const byPlayCount = (songA: SongItem, songB: SongItem) =>
	descending(songA.playCount, songB.playCount) || songA.label.localeCompare(songB.label);

const totalPlays = (songs: SongItem[]) => sum(songs, (song) => song.playCount);

/** Average of the songs' pace, each song counted once per completed play. */
function averagePace(songs: SongItem[]) {
	const timed = songs.filter((song) => song.summary.pace !== null);
	const plays = totalPlays(timed);
	return plays > 0 ? sum(timed, (song) => song.summary.pace! * song.playCount) / plays : null;
}

/** The songs' pace compared with my usual pace, each song weighted by its counted plays. */
function averagePaceVsUsual(songs: SongItem[]): GenreCount['paceVsUsual'] {
	const measured = songs.flatMap((song) => (song.paceVsUsual ? [song.paceVsUsual] : []));
	const count = sum(measured, (value) => value.count);
	return count > 0
		? { delta: sum(measured, (value) => value.delta * value.count) / count, count }
		: null;
}

/** Sort value per key, smaller first: most plays, fastest pace, most faster than usual. */
const GENRE_SORT_VALUE: Record<GenreSortKey, (genre: GenreCount) => number> = {
	count: (genre) => -genre.count,
	pace: (genre) => genre.pace ?? Infinity,
	paceVsUsual: (genre) => genre.paceVsUsual?.delta ?? Infinity
};

/**
 * Plays per key (e.g. subgenre): the `topParts` biggest, plus everything else, unknown keys
 * included, as one rest entry.
 */
function toParts(
	songs: SongItem[],
	key: (song: SongItem) => string | null,
	topParts: number,
	restLabel: string
): GenreCount['parts'] {
	const ranked = Array.from(rollup(songs, totalPlays, key), ([label, count]) => ({ label, count }))
		.filter((part): part is { label: string; count: number } => part.label !== null)
		.sort(
			(partA, partB) =>
				descending(partA.count, partB.count) || partA.label.localeCompare(partB.label)
		);
	const parts = ranked.slice(0, topParts);
	const restCount = totalPlays(songs) - sum(parts, (part) => part.count);
	return restCount > 0 ? [...parts, { label: restLabel, count: restCount, isRest: true }] : parts;
}

/**
 * The `top` most played main genres, plus "Other" for the remaining genres and songs
 * without a genre. Ordered by play count (most first), by pace (fastest first) or by pace
 * compared with my usual pace (most faster first); "Other" stays last either way.
 */
export function getGenreRanking(
	top: number,
	{
		sortBy = 'count',
		topParts = 3,
		otherLabel = 'Other',
		restLabel = '...'
	}: { sortBy?: GenreSortKey; topParts?: number; otherLabel?: string; restLabel?: string } = {}
): GenreCount[] {
	const songsByGenre = group(
		allSongs.filter((song) => song.playCount > 0),
		(song) => song.mainGenre
	);
	const ranked = Array.from(songsByGenre, ([label, songs]) => ({ label, songs }))
		.filter((genre): genre is { label: string; songs: SongItem[] } => genre.label !== null)
		.sort(
			(genreA, genreB) =>
				descending(totalPlays(genreA.songs), totalPlays(genreB.songs)) ||
				genreA.label.localeCompare(genreB.label)
		);

	const toGenre = (
		label: string,
		songs: SongItem[],
		partKey: (song: SongItem) => string | null
	): GenreCount => ({
		label,
		count: totalPlays(songs),
		parts: toParts(songs, partKey, topParts, restLabel),
		songs: [...songs].sort(byPlayCount),
		pace: averagePace(songs),
		paceVsUsual: averagePaceVsUsual(songs)
	});

	const genres = ranked
		.slice(0, top)
		.map((genre) => toGenre(genre.label, genre.songs, (song) => song.subgenre));
	const sortValue = GENRE_SORT_VALUE[sortBy];
	genres.sort((genreA, genreB) => sortValue(genreA) - sortValue(genreB));

	// "Other" is made of the remaining genres, so its parts are genres instead of subgenres.
	const otherSongs = [
		...ranked.slice(top).flatMap((genre) => genre.songs),
		...(songsByGenre.get(null) ?? [])
	];
	return otherSongs.length > 0
		? [...genres, toGenre(otherLabel, otherSongs, (song) => song.mainGenre)]
		: genres;
}
