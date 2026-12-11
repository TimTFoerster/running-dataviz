import { mean } from 'd3';

/**
 * How fast I usually run at a given spot, learned from all song plays.
 *
 * The map is split into square cells, and each cell further by running direction (the same
 * spot is uphill one way and downhill the other). A cell's usual speed is the median speed
 * over the time spent in it, but only if enough different runs passed through it:
 * a route run once says nothing about what is "usual" there.
 *
 * Every point counts by the time it stands for: the watch records more often when the speed
 * changes (sprints, stops), so a plain average over points overrates those moments.
 */

const CELL_SIZE_M = 25;
const DIRECTION_SECTORS = 8;
const MIN_RUNS_PER_CELL = 3;
/** Share of a window's points that must lie in well-known cells for the window to count. */
const MIN_COVERAGE = 0.6;
/** Points closer than this give no usable running direction (GPS jitter). */
const MIN_STEP_M = 1;

/** A point stands for at most this long (s), so a recording gap doesn't count as one long stretch. */
const MAX_POINT_SECONDS = 10;

const toPace = (speedMps) => 1000 / 60 / speedMps;

/**
 * Seconds each timeline point stands for: until the next point (the last one: since the
 * previous point), at most MAX_POINT_SECONDS.
 */
export function pointDurations(timeline) {
	return timeline.map((point, index) => {
		const next = timeline[index + 1];
		const previous = timeline[index - 1];
		const seconds = next
			? next.elapsed_s - point.elapsed_s
			: previous
				? point.elapsed_s - previous.elapsed_s
				: 1;
		return Math.max(0, Math.min(MAX_POINT_SECONDS, seconds));
	});
}

/** Mean of values weighted by their weights; null if the weights add up to nothing. */
export function weightedMean(values, weights) {
	let sum = 0;
	let total = 0;
	values.forEach((value, index) => {
		sum += value * weights[index];
		total += weights[index];
	});
	return total > 0 ? sum / total : null;
}

/** The value at half of the total weight. */
function weightedMedian(values, weights) {
	const sorted = values.map((value, index) => [value, weights[index]]).sort((a, b) => a[0] - b[0]);
	const half = sorted.reduce((total, [, weight]) => total + weight, 0) / 2;
	let cumulative = 0;
	for (const [value, weight] of sorted) {
		cumulative += weight;
		if (cumulative >= half) return value;
	}
	return sorted.at(-1)?.[0];
}

export function createLocationBaseline(plays, { minSpeedMps }) {
	const located = plays.flatMap((play) => play.timeline.filter((point) => point.lat !== null));
	if (located.length === 0) return { relativePace: () => null, usualSpeeds: () => null };

	// Local flat projection to metres around the area's mean latitude.
	const metresPerLon = 111_320 * Math.cos((mean(located, (point) => point.lat) * Math.PI) / 180);
	const metresPerLat = 110_540;
	const project = (point) => [point.lon * metresPerLon, point.lat * metresPerLat];

	/** Cell key of each timeline point (null if it has no position or direction). */
	function cellKeys(timeline) {
		return timeline.map((point, index) => {
			const neighbour = timeline[index + 1] ?? timeline[index - 1];
			if (point.lat === null || !neighbour || neighbour.lat === null) return null;
			const [x, y] = project(point);
			const [nx, ny] = project(neighbour);
			// Direction of travel: towards the next point, or from the previous one at the end.
			const [dx, dy] = timeline[index + 1] ? [nx - x, ny - y] : [x - nx, y - ny];
			if (Math.hypot(dx, dy) < MIN_STEP_M) return null;
			const angle = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI);
			const sector = Math.floor(angle / ((2 * Math.PI) / DIRECTION_SECTORS)) % DIRECTION_SECTORS;
			return `${Math.floor(x / CELL_SIZE_M)}:${Math.floor(y / CELL_SIZE_M)}:${sector}`;
		});
	}

	const keysByPlay = new Map(plays.map((play) => [play.play_id, cellKeys(play.timeline)]));
	const durationsByPlay = new Map(
		plays.map((play) => [play.play_id, pointDurations(play.timeline)])
	);

	// Collect speeds, how long each was held, and the runs they came from per cell.
	const cells = new Map();
	for (const play of plays) {
		const durations = durationsByPlay.get(play.play_id);
		keysByPlay.get(play.play_id).forEach((key, index) => {
			const speed = play.timeline[index].speed_mps;
			if (key === null || !(speed >= minSpeedMps) || durations[index] === 0) return;
			const cell = cells.get(key) ?? { speeds: [], seconds: [], runs: new Set() };
			cell.speeds.push(speed);
			cell.seconds.push(durations[index]);
			cell.runs.add(play.run_id);
			cells.set(key, cell);
		});
	}
	const usualSpeed = new Map(
		[...cells]
			.filter(([, cell]) => cell.runs.size >= MIN_RUNS_PER_CELL)
			.map(([key, cell]) => [key, weightedMedian(cell.speeds, cell.seconds)])
	);

	return {
		/**
		 * Usual speed at each point of a play's timeline (undefined where unknown), or null if
		 * too few of its points lie in well-known cells to say what's usual along the song.
		 */
		usualSpeeds(play) {
			const speeds = keysByPlay.get(play.play_id).map((key) => usualSpeed.get(key));
			const knownCount = speeds.filter((speed) => speed !== undefined).length;
			return knownCount >= speeds.length * MIN_COVERAGE && knownCount > 0 ? speeds : null;
		},

		/**
		 * Pace over the given timeline points minus the usual pace at the same spots
		 * (min/km; negative = faster than usual). Null if too few points are in known cells.
		 */
		relativePace(play, indices) {
			const keys = keysByPlay.get(play.play_id);
			const known = indices.filter(
				(index) => usualSpeed.has(keys[index]) && play.timeline[index].speed_mps >= minSpeedMps
			);
			if (indices.length === 0 || known.length < indices.length * MIN_COVERAGE) return null;

			// Weighted by time: the average speed over the song, not over the recorded points.
			const durations = durationsByPlay.get(play.play_id);
			const weights = known.map((index) => durations[index]);
			const actual = weightedMean(
				known.map((index) => play.timeline[index].speed_mps),
				weights
			);
			const usual = weightedMean(
				known.map((index) => usualSpeed.get(keys[index])),
				weights
			);
			if (actual === null || usual === null) return null;
			return { pace: toPace(actual), relative: toPace(actual) - toPace(usual) };
		}
	};
}
