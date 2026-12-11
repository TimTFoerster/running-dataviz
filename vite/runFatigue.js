import { readFileSync } from 'node:fs';
import { isSkipped } from '../src/lib/skips.js';

/** A play from song_plays.json, skipped only if skipped within its first minute (see skips.js). */
const withSkips = (play) => ({ ...play, skipped: isSkipped(play.skipped, play.ms_played) });
import { fileURLToPath } from 'node:url';
import { median, range, rollup } from 'd3';

/**
 * Vite plugin providing `virtual:run-fatigue`: heart rate, cadence and pace as density curves,
 * grouped two ways: per tenth of the run (by distance) and per music genre playing. Built from the samples recorded while
 * songs played (song_plays.json, too big to ship), so only the small curves reach the browser.
 */

const VIRTUAL_ID = 'virtual:run-fatigue';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
const DECILES = 10;
/** Shorter runs barely warm up: their tenths say little about fatigue. */
const MIN_RUN_KM = 3;
/** Slower than this (m/s, ~8:20 min/km) is walking or standing. */
const MIN_RUNNING_SPEED = 2;
const MIN_RUNNING_CADENCE = 140;
/** Genres with their own row; the rest (and songs without a genre) share the "Other" row. */
const TOP_GENRES = 5;
const OTHER_GENRE = 'Other';

const capitalizeWords = (value) => value.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());

/** Per metric: value of a sample, shown range, kernel width and spacing of the density samples. */
const METRICS = {
	heartRate: { select: (point) => point.heart_rate, domain: [110, 200], bandwidth: 3, step: 1 },
	cadence: { select: (point) => point.cadence_spm, domain: [145, 190], bandwidth: 1.5, step: 1 },
	// From speed rather than the recorded pace, which explodes when nearly standing.
	pace: {
		select: (point) => 1000 / 60 / point.speed_mps,
		domain: [4, 8],
		bandwidth: 0.08,
		step: 0.05
	}
};

const gaussian = (value) => Math.exp(-0.5 * value * value) / Math.sqrt(2 * Math.PI);

/** Gaussian kernel density, sampled every `step` across the domain. */
function density(values, [min, max], bandwidth, step) {
	const count = Math.round((max - min) / step);
	return range(count + 1).map((index) => {
		const at = min + index * step;
		let sum = 0;
		for (const value of values) sum += gaussian((at - value) / bandwidth);
		return Number((sum / (values.length * bandwidth)).toFixed(5));
	});
}

function toRow(label, values, domain, bandwidth, step) {
	return {
		label,
		count: values.length,
		median: values.length ? Number(median(values).toFixed(2)) : null,
		density: values.length ? density(values, domain, bandwidth, step) : []
	};
}

function buildFatigue(plays, runs) {
	const distanceByRun = new Map(runs.map((run) => [run.run_id, run.summary.distance_km * 1000]));
	const samples = Object.fromEntries(
		Object.keys(METRICS).map((key) => [key, range(DECILES).map(() => [])])
	);
	const runIds = new Set();
	const countedPlays = plays.filter(
		(play) => (distanceByRun.get(play.run_id) ?? 0) >= MIN_RUN_KM * 1000
	);

	// The most played genres (as in the genre race: completed plays), the rest as "Other".
	const playsPerGenre = rollup(
		countedPlays.filter((play) => !play.skipped && play.genre),
		(genrePlays) => genrePlays.length,
		(play) => play.genre
	);
	const topGenres = Array.from(playsPerGenre)
		.sort(([genreA, countA], [genreB, countB]) => countB - countA || genreA.localeCompare(genreB))
		.slice(0, TOP_GENRES)
		.map(([genre]) => genre);
	const genreLabels = [...topGenres.map(capitalizeWords), OTHER_GENRE];
	const genreRow = (genre) => {
		const index = topGenres.indexOf(genre);
		return index === -1 ? topGenres.length : index;
	};
	const genreSamples = Object.fromEntries(
		Object.keys(METRICS).map((key) => [key, genreLabels.map(() => [])])
	);

	for (const play of countedPlays) {
		const runDistance = distanceByRun.get(play.run_id);
		runIds.add(play.run_id);
		const genreIndex = genreRow(play.genre);
		for (const point of play.timeline) {
			if (!(point.speed_mps >= MIN_RUNNING_SPEED) || !(point.cadence_spm >= MIN_RUNNING_CADENCE)) {
				continue;
			}
			const progress = (play.run_distance_start_km * 1000 + point.distance_m) / runDistance;
			const decile = Math.max(0, Math.min(DECILES - 1, Math.floor(progress * DECILES)));
			for (const [key, { select }] of Object.entries(METRICS)) {
				const value = select(point);
				if (!Number.isFinite(value)) continue;
				samples[key][decile].push(value);
				genreSamples[key][genreIndex].push(value);
			}
		}
	}

	return {
		runCount: runIds.size,
		metrics: Object.fromEntries(
			Object.entries(METRICS).map(([key, { domain, bandwidth, step }]) => [
				key,
				{
					domain,
					step,
					median: Number(median(samples[key].flat()).toFixed(2)),
					deciles: samples[key].map((values, index) =>
						toRow(`${index * 10}–${index * 10 + 10} %`, values, domain, bandwidth, step)
					),
					genres: genreSamples[key].map((values, index) =>
						toRow(genreLabels[index], values, domain, bandwidth, step)
					)
				}
			])
		)
	};
}

export function runFatigue(songPlaysSource, runsSource) {
	const toPath = (source) => (source instanceof URL ? fileURLToPath(source) : source);
	return {
		name: 'run-fatigue',
		resolveId(id) {
			if (id === VIRTUAL_ID) return RESOLVED_ID;
		},
		load(id) {
			if (id !== RESOLVED_ID) return;
			this.addWatchFile(toPath(songPlaysSource));
			this.addWatchFile(toPath(runsSource));
			const plays = JSON.parse(readFileSync(toPath(songPlaysSource), 'utf8')).map(withSkips);
			const runs = JSON.parse(readFileSync(toPath(runsSource), 'utf8'));
			return `export default ${JSON.stringify(buildFatigue(plays, runs))};`;
		}
	};
}
