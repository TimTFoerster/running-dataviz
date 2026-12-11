import { readFileSync } from 'node:fs';
import { isSkipped } from '../src/lib/skips.js';

/** A play from song_plays.json, skipped only if skipped within its first minute (see skips.js). */
const withSkips = (play) => ({ ...play, skipped: isSkipped(play.skipped, play.ms_played) });
import { fileURLToPath } from 'node:url';
import { group, interpolateNumber, mean, range, rollup } from 'd3';
import { createLocationBaseline, pointDurations, weightedMean } from './locationBaseline.js';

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
/** Slower than this (min/km) on average means walking or standing: says nothing about the music. */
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

/**
 * Resample one play's timeline into SAMPLES buckets along song progress: per bucket the mean
 * over time (each point weighted by how long it stands for, see pointDurations).
 */
function resample(timeline, select) {
	const durations = pointDurations(timeline);
	const bucketOf = (index) =>
		Math.max(0, Math.min(SAMPLES - 1, Math.floor((timeline[index].progress_pct / 100) * SAMPLES)));
	const valid = range(timeline.length).filter(
		(index) => Number.isFinite(select(timeline[index])) && durations[index] > 0
	);
	const means = rollup(
		valid,
		(indices) =>
			weightedMean(
				indices.map((index) => select(timeline[index])),
				indices.map((index) => durations[index])
			),
		bucketOf
	);
	return fillGaps(range(SAMPLES).map((index) => means.get(index) ?? undefined));
}

/** Average several resampled series point by point. */
function averageSeries(series) {
	const valid = series.filter(Boolean);
	if (valid.length === 0) return null;
	return range(SAMPLES).map((index) => Number(mean(valid, (values) => values[index]).toFixed(2)));
}

/**
 * How much faster or slower I ran during a song than I usually run at the same spots,
 * in s/km (negative = faster). Comparing location by location cancels out hills, turns and
 * crossings. Null if the song wasn't running pace or played where I've rarely run.
 */
function paceVsUsualOf(play, baseline) {
	const result = baseline.relativePace(
		play,
		play.timeline.map((_, index) => index)
	);
	if (!result || result.pace > MAX_RUNNING_PACE) return null;
	return result.relative * 60;
}

function buildTimelines(plays) {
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

		// Pace compared with my usual pace there, over all completed plays: warm-ups and
		// cool-downs happen at the same spots as usual, so the comparison factors them out.
		const compared = completed.flatMap((play) => {
			const difference = paceVsUsualOf(play, baseline);
			return difference === null ? [] : [{ play, difference }];
		});
		const differences = compared.map(({ difference }) => difference);

		// The tile's pace and usual-pace lines come from exactly the plays compared above.
		const comparedSpeed = averageSeries(
			compared.map(({ play }) =>
				resample(play.timeline, (point) =>
					point.speed_mps >= MIN_SPEED_MPS ? point.speed_mps : null
				)
			)
		);
		const usualSpeed = averageSeries(
			compared.map(({ play }) => {
				const usual = baseline.usualSpeeds(play);
				if (!usual) return null;
				const usualByPoint = new Map(play.timeline.map((point, index) => [point, usual[index]]));
				return resample(play.timeline, (point) => usualByPoint.get(point));
			})
		);

		timelines[trackId] = {
			pace: speed.map((value) => Number(toPace(value).toFixed(2))),
			usualPace: usualSpeed?.map((value) => Number(toPace(value).toFixed(2))) ?? null,
			comparedPace: comparedSpeed?.map((value) => Number(toPace(value).toFixed(2))) ?? null,
			heartRate,
			cadence,
			paceVsUsual:
				differences.length > 0
					? { delta: Math.round(mean(differences)), count: differences.length }
					: null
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
			const plays = JSON.parse(readFileSync(sourcePath, 'utf8')).map(withSkips);
			return `export default ${JSON.stringify(buildTimelines(plays))};`;
		}
	};
}
