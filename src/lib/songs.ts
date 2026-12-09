import songTimelines from 'virtual:song-timelines';
import { shortSubgenre } from '#lib/genres.ts';
import { runsAnalysis, HALF_MARATHON_RUN_ID, type SongPlay } from '#lib/runs.ts';

export interface SongContext {
	location: string;
	activity: string;
	startTime: string;
}

/** Metric values over the course of a song, sampled at equal steps, averaged over its plays. */
export interface SongTimeline {
	pace: number[];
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
	contexts: SongContext[];
	/** Averages over all plays of the song. */
	summary: {
		pace: number | null;
		distance: number;
		heartRate: number;
		cadence: number;
		/** Tempo of the song itself. */
		bpm: number | null;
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
}

interface Play extends SongPlay {
	run_id: string;
	previousSongPace: number | null;
}

const MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM = 70;
const MAX_AVERAGE_PACE_MIN_KM = 6.5;

function average(plays: Play[], select: (play: Play) => number | null) {
	const values = plays
		.map(select)
		.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
	return values.length > 0
		? values.reduce((total, value) => total + value, 0) / values.length
		: null;
}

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
		location: isHalfMarathon ? 'Englischer Garten' : 'Olympiapark',
		activity: isHalfMarathon ? 'Halbmarathon' : 'Training',
		startTime: play.start_ts
	};
}

function collectPlaysBySong() {
	const playsBySong = new Map<string, Play[]>();

	for (const run of runsAnalysis) {
		const seenInRun = new Set<string>();
		const isHalfMarathon = run.run_id === HALF_MARATHON_RUN_ID;

		for (const [index, song] of run.songs_played.entries()) {
			const previousSongPace = run.songs_played[index - 1]?.run_avg_pace_min_km ?? null;
			// The half marathon repeats songs across laps: count each song only once there.
			if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
			seenInRun.add(song.track_id);

			const plays = playsBySong.get(song.track_id) ?? [];
			plays.push({ ...song, run_id: run.run_id, previousSongPace });
			playsBySong.set(song.track_id, plays);
		}
	}
	return playsBySong;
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
		contexts: completedPlays.map(toContext),
		summary: {
			pace: average(plays, (play) => play.run_avg_pace_min_km),
			distance: (average(plays, (play) => play.run_distance_m) ?? 0) / 1000,
			heartRate: average(plays, (play) => play.run_avg_heart_rate) ?? 0,
			cadence: average(plays, (play) => play.run_avg_cadence_spm) ?? 0,
			bpm: average(plays, (play) => play.bpm)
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
		timeline: songTimelines[id] ?? null
	};
}

/** Every song heard during a run, including ones that were only skipped. */
export const allSongs: SongItem[] = [...collectPlaysBySong()].map(([id, plays]) =>
	toSongItem(id, plays)
);

export const songsById = new Map(allSongs.map((song) => [song.id, song]));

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
		comparison.paceDelta >= -MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM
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
}

/** Average of the songs' pace, each song counted once per completed play. */
function averagePace(songs: SongItem[]) {
	const timed = songs.filter((song) => song.summary.pace !== null);
	const plays = timed.reduce((sum, song) => sum + song.playCount, 0);
	return plays > 0
		? timed.reduce((sum, song) => sum + (song.summary.pace ?? 0) * song.playCount, 0) / plays
		: null;
}

const byPlayCount = (songA: SongItem, songB: SongItem) =>
	songB.playCount - songA.playCount || songA.label.localeCompare(songB.label);

type Tally = Map<string | null, number>;

const addTo = (tally: Tally, key: string | null, count: number) =>
	tally.set(key, (tally.get(key) ?? 0) + count);

/** Entries with a label, most counted first. */
const rank = (tally: Tally) =>
	[...tally]
		.filter((entry): entry is [string, number] => entry[0] !== null && entry[1] > 0)
		.sort(([labelA, countA], [labelB, countB]) => countB - countA || labelA.localeCompare(labelB))
		.map(([label, count]) => ({ label, count }));

/** The `topParts` biggest entries, plus everything else (unlabelled included) as one rest entry. */
function toParts(tally: Tally, topParts: number, restLabel: string) {
	const ranked = rank(tally);
	const total = [...tally.values()].reduce((sum, count) => sum + count, 0);
	const parts = ranked.slice(0, topParts);
	const restCount = total - parts.reduce((sum, part) => sum + part.count, 0);
	return restCount > 0 ? [...parts, { label: restLabel, count: restCount, isRest: true }] : parts;
}

/**
 * The `top` most played main genres, plus "Other" for the remaining genres and songs
 * without a genre. Ordered by play count (most first) or by pace (fastest first;
 * "Other" stays last either way).
 */
export function getGenreRanking(
	top: number,
	{
		sortBy = 'count',
		topParts = 3,
		otherLabel = 'Other',
		restLabel = '...'
	}: { sortBy?: 'count' | 'pace'; topParts?: number; otherLabel?: string; restLabel?: string } = {}
): GenreCount[] {
	const counts: Tally = new Map();
	const subgenres = new Map<string | null, Tally>();
	const songsByGenre = new Map<string | null, SongItem[]>();
	for (const song of allSongs) {
		if (song.playCount === 0) continue;
		addTo(counts, song.mainGenre, song.playCount);
		songsByGenre.set(song.mainGenre, [...(songsByGenre.get(song.mainGenre) ?? []), song]);
		const genreSubgenres = subgenres.get(song.mainGenre) ?? new Map();
		addTo(genreSubgenres, song.subgenre, song.playCount);
		subgenres.set(song.mainGenre, genreSubgenres);
	}

	const ranked = rank(counts);
	const genres: GenreCount[] = ranked.slice(0, top).map((genre) => {
		const songs = (songsByGenre.get(genre.label) ?? []).sort(byPlayCount);
		return {
			...genre,
			parts: toParts(subgenres.get(genre.label) ?? new Map(), topParts, restLabel),
			songs,
			pace: averagePace(songs)
		};
	});
	if (sortBy === 'pace') {
		genres.sort((genreA, genreB) => (genreA.pace ?? Infinity) - (genreB.pace ?? Infinity));
	}

	const otherGenres: Tally = new Map(ranked.slice(top).map((genre) => [genre.label, genre.count]));
	addTo(otherGenres, null, counts.get(null) ?? 0);
	const otherCount = [...otherGenres.values()].reduce((sum, count) => sum + count, 0);
	const otherSongs = [...otherGenres.keys()]
		.flatMap((genre) => songsByGenre.get(genre) ?? [])
		.sort(byPlayCount);

	return otherCount > 0
		? [
				...genres,
				{
					label: otherLabel,
					count: otherCount,
					parts: toParts(otherGenres, topParts, restLabel),
					songs: otherSongs,
					pace: averagePace(otherSongs)
				}
			]
		: genres;
}
