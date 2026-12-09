import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Vite plugin providing `virtual:song-timelines`.
 *
 * song_plays.json is ~10 MB, far too big to ship to the browser. This plugin reads it at
 * build/dev time and exports only a compact, per-song timeline (pace, heart rate, cadence),
 * resampled to a fixed number of points and averaged over all completed plays of a song.
 */

const VIRTUAL_ID = 'virtual:song-timelines';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const SAMPLES = 24;
const HALF_MARATHON_RUN_ID = '456577483505';
const MIN_SPEED_MPS = 0.5;

const mean = (values) =>
	values.length > 0 ? values.reduce((total, value) => total + value, 0) / values.length : null;

/** Fill null gaps by linear interpolation (edges take the nearest known value). */
function fillGaps(values) {
	const known = values.flatMap((value, index) => (value === null ? [] : [index]));
	if (known.length === 0) return null;

	return values.map((value, index) => {
		if (value !== null) return value;
		const next = known.find((knownIndex) => knownIndex > index);
		const previous = known.findLast((knownIndex) => knownIndex < index);
		if (previous === undefined) return values[next];
		if (next === undefined) return values[previous];
		const ratio = (index - previous) / (next - previous);
		return values[previous] + (values[next] - values[previous]) * ratio;
	});
}

/** Resample one play's timeline into SAMPLES buckets along song progress. */
function resample(timeline, select) {
	const buckets = Array.from({ length: SAMPLES }, () => []);
	for (const point of timeline) {
		const value = select(point);
		if (typeof value !== 'number' || !Number.isFinite(value)) continue;
		const index = Math.min(SAMPLES - 1, Math.floor((point.progress_pct / 100) * SAMPLES));
		buckets[Math.max(0, index)].push(value);
	}
	return fillGaps(buckets.map(mean));
}

/** Average several resampled series point by point. */
function averageSeries(series) {
	const valid = series.filter(Boolean);
	if (valid.length === 0) return null;
	return Array.from({ length: SAMPLES }, (_, index) =>
		Number(mean(valid.map((values) => values[index])).toFixed(2))
	);
}

function buildTimelines(plays) {
	const seenInHalfMarathon = new Set();
	const playsByTrack = new Map();

	for (const play of plays) {
		if (play.run_id === HALF_MARATHON_RUN_ID) {
			if (seenInHalfMarathon.has(play.track_id)) continue;
			seenInHalfMarathon.add(play.track_id);
		}
		const trackPlays = playsByTrack.get(play.track_id) ?? [];
		trackPlays.push(play);
		playsByTrack.set(play.track_id, trackPlays);
	}

	const timelines = {};
	for (const [trackId, trackPlays] of playsByTrack) {
		const completed = trackPlays.filter((play) => !play.skipped);
		const source = completed.length > 0 ? completed : trackPlays;

		// Average speed rather than pace: pace explodes when standing still.
		const speed = averageSeries(
			source.map((play) =>
				resample(play.timeline, (point) =>
					point.speed_mps >= MIN_SPEED_MPS ? point.speed_mps : null
				)
			)
		);
		const heartRate = averageSeries(
			source.map((play) => resample(play.timeline, (point) => point.heart_rate))
		);
		const cadence = averageSeries(
			source.map((play) => resample(play.timeline, (point) => point.cadence_spm))
		);

		if (!speed || !heartRate || !cadence) continue;

		timelines[trackId] = {
			pace: speed.map((value) => Number((1000 / 60 / value).toFixed(2))),
			heartRate,
			cadence
		};
	}
	return timelines;
}

export function songTimelines(source) {
	const sourcePath = source instanceof URL ? fileURLToPath(source) : source;
	return {
		name: 'song-timelines',
		resolveId(id) {
			if (id === VIRTUAL_ID) return RESOLVED_ID;
		},
		load(id) {
			if (id !== RESOLVED_ID) return;
			this.addWatchFile(sourcePath);
			const plays = JSON.parse(readFileSync(sourcePath, 'utf8'));
			return `export default ${JSON.stringify(buildTimelines(plays))};`;
		}
	};
}
