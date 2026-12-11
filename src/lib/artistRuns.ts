import { olympiaparkRuns, type RunItem, type SongPlay } from '#lib/runs.ts';
import type { AudioFeatureKey } from '#lib/metrics.ts';

/** Share of a run's songs one artist needs for the run to count as "mostly that artist". */
const MIN_ARTIST_SHARE = 0.5;
/** Fewer songs than this say little about a run. */
const MIN_SONGS = 3;

/** A run in which most songs were by one artist, as a tile (see SongFeaturesTile). */
export interface ArtistRun {
	/** The run's id. */
	id: string;
	run: RunItem;
	/** E.g. "Lauf am 1. Juli 2026". */
	label: string;
	/** E.g. "9 von 9 Songs von Heaven Shall Burn". */
	artist: string;
	artistName: string;
	/** The artist's cover played most often in the run. */
	image: string | null;
	/** Share of the run's songs by the artist (0 to 1). */
	share: number;
	/** Audio features averaged over the run's songs. */
	summary: Record<AudioFeatureKey, number | null>;
}

const average = (plays: SongPlay[], value: (play: SongPlay) => number | null) => {
	const values = plays.flatMap((play) => value(play) ?? []);
	return values.length > 0 ? values.reduce((sum, item) => sum + item, 0) / values.length : null;
};

/** The most frequent value (first seen wins ties). */
function mostFrequent<T>(values: T[]): [T, number] | null {
	const counts = new Map<T, number>();
	for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
	let best: [T, number] | null = null;
	for (const entry of counts) if (!best || entry[1] > best[1]) best = entry;
	return best;
}

/** Olympiapark runs where more than half of the songs heard were by one artist, most one-sided first. */
export const artistRuns: ArtistRun[] = olympiaparkRuns
	.flatMap((run): ArtistRun[] => {
		const plays = run.songs.filter((song) => !song.skipped);
		if (plays.length < MIN_SONGS) return [];
		const top = mostFrequent(plays.map((play) => play.artist));
		if (!top) return [];
		const [artistName, count] = top;
		const share = count / plays.length;
		if (share <= MIN_ARTIST_SHARE) return [];
		const artistPlays = plays.filter((play) => play.artist === artistName);
		const image = mostFrequent(artistPlays.flatMap((play) => play.cover_url ?? []))?.[0] ?? null;
		return [
			{
				id: run.id,
				run,
				label: run.label,
				artist: `${count} von ${plays.length} Songs von ${artistName}`,
				artistName,
				image,
				share,
				summary: {
					bpm: average(plays, (play) => play.bpm),
					energy: average(plays, (play) => play.energy),
					valence: average(plays, (play) => play.valence),
					danceability: average(plays, (play) => play.danceability)
				}
			}
		];
	})
	.sort(
		(runA, runB) => runB.share - runA.share || runA.run.startTime.localeCompare(runB.run.startTime)
	);
