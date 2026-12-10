import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { group, interpolateNumber, max, mean, range, rollup } from 'd3';
import { createLocationBaseline } from './locationBaseline.js';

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
/** Seconds at the start and at the end of a song whose pace is compared. */
const EDGE_WINDOW_S = 10;
/** Slower than this (min/km) means walking or standing: such windows say nothing about the music. */
const MAX_RUNNING_PACE = 8;

const toPace = (speedMps) => 1000 / 60 / speedMps;

/** Fill null gaps by interpolating between known neighbours (edges take the nearest value). */
function fillGaps(values) {
	const known = values.flatMap((value, index) => (value === undefined ? [] : [index]));
	if (known.length === 0) return null;

	return values.map((value, index) => {
		if (value !== undefined) return value;
		const next = known.find((knownIndex) => knownIndex > index) ?? known.at(-1);
		const previous = known.findLast((knownIndex) => knownIndex < index) ?? next;
		const ratio = next === previous ? 0 : (index - previous) / (next - previous);
		return interpolateNumber(values[previous], values[next])(ratio);
	});
}

/** Resample one play's timeline into SAMPLES buckets along song progress (mean per bucket). */
function resample(timeline, select) {
	const bucketOf = (point) =>
		Math.max(0, Math.min(SAMPLES - 1, Math.floor((point.progress_pct / 100) * SAMPLES)));
	const valid = timeline.filter((point) => Number.isFinite(select(point)));
	const means = rollup(valid, (points) => mean(points, select), bucketOf);
	return fillGaps(range(SAMPLES).map((index) => means.get(index)));
}

/** Average several resampled series point by point. */
function averageSeries(series) {
	const valid = series.filter(Boolean);
	if (valid.length === 0) return null;
	return range(SAMPLES).map((index) => Number(mean(valid, (values) => values[index]).toFixed(2)));
}

/** Plays that opened or closed their run (counting completed plays only). */
function edgePlayIds(plays) {
	const ids = new Set();
	for (const runPlays of group(plays, (play) => play.run_id).values()) {
		const completed = runPlays
			.filter((play) => !play.skipped)
			.sort((playA, playB) => playA.run_elapsed_start_s - playB.run_elapsed_start_s);
		if (completed.length === 0) continue;
		ids.add(completed[0].play_id);
		ids.add(completed.at(-1).play_id);
	}
	return ids;
}

/**
 * How the pace changed from a song's first EDGE_WINDOW_S seconds to its last ones, in s/km
 * (negative = faster), corrected for location: each window is measured against how fast I
 * usually run at those spots, so hills, turns and crossings cancel out.
 * Null if a window isn't running pace or lies where I've rarely run.
 */
function paceChangeOf(play, baseline) {
	const duration = max(play.timeline, (point) => point.elapsed_s);
	const indicesWhere = (test) =>
		play.timeline.flatMap((point, index) => (test(point) ? [index] : []));
	const start = baseline.relativePace(
		play,
		indicesWhere((point) => point.elapsed_s <= EDGE_WINDOW_S)
	);
	const end = baseline.relativePace(
		play,
		indicesWhere((point) => point.elapsed_s >= duration - EDGE_WINDOW_S)
	);
	if (!start || !end || start.pace > MAX_RUNNING_PACE || end.pace > MAX_RUNNING_PACE) return null;
	return (end.relative - start.relative) * 60;
}

function buildTimelines(plays) {
	const edgeIds = edgePlayIds(plays);
	const baseline = createLocationBaseline(plays, { minSpeedMps: MIN_SPEED_MPS });

	// The half marathon repeats songs across laps: count each song only once there.
	const seenInHalfMarathon = new Set();
	const countedPlays = plays.filter((play) => {
		if (play.run_id !== HALF_MARATHON_RUN_ID) return true;
		if (seenInHalfMarathon.has(play.track_id)) return false;
		seenInHalfMarathon.add(play.track_id);
		return true;
	});

	const timelines = {};
	for (const [trackId, trackPlays] of group(countedPlays, (play) => play.track_id)) {
		const completed = trackPlays.filter((play) => !play.skipped);
		const source = completed.length > 0 ? completed : trackPlays;
		const average = (select) =>
			averageSeries(source.map((play) => resample(play.timeline, select)));

		// Average speed rather than pace: pace explodes when standing still.
		const speed = average((point) => (point.speed_mps >= MIN_SPEED_MPS ? point.speed_mps : null));
		const heartRate = average((point) => point.heart_rate);
		const cadence = average((point) => point.cadence_spm);
		if (!speed || !heartRate || !cadence) continue;

		// How the pace changed within the song: only completed plays from the middle of a run.
		const changes = completed
			.filter((play) => !edgeIds.has(play.play_id))
			.map((play) => paceChangeOf(play, baseline))
			.filter((change) => change !== null);

		// Usual pace at the spots where the song played, averaged like the pace itself.
		const usualSpeed = averageSeries(
			source.map((play) => {
				const usual = baseline.usualSpeeds(play);
				if (!usual) return null;
				const usualByPoint = new Map(play.timeline.map((point, index) => [point, usual[index]]));
				return resample(play.timeline, (point) => usualByPoint.get(point));
			})
		);

		timelines[trackId] = {
			pace: speed.map((value) => Number(toPace(value).toFixed(2))),
			usualPace: usualSpeed?.map((value) => Number(toPace(value).toFixed(2))) ?? null,
			heartRate,
			cadence,
			paceChange:
				changes.length > 0 ? { delta: Math.round(mean(changes)), count: changes.length } : null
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
