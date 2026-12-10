import { quantileSorted, scaleLinear } from 'd3';
import { BASE_COLORS } from '#lib/constants.js';

export type MetricKey = 'pace' | 'distance' | 'heartRate' | 'cadence' | 'bpm';

/** Metrics measured on a run (as opposed to properties of the music). */
export type RunMetricKey = Exclude<MetricKey, 'bpm'>;

export interface MetricRange {
	min: number;
	max: number;
}

export type MetricColors = Record<MetricKey, string>;

export const METRICS: Record<
	MetricKey,
	{ label: string; icon: string; unit: string; inverted: boolean }
> = {
	pace: { label: 'Pace', icon: 'speed', unit: 'min/km', inverted: true },
	distance: { label: 'Distanz', icon: 'route', unit: 'Kilometer', inverted: false },
	heartRate: { label: 'Puls', icon: 'ecg_heart', unit: 'bpm', inverted: false },
	cadence: { label: 'Kadenz', icon: 'steps', unit: 'Schritte pro Minute', inverted: false },
	bpm: { label: 'Song-BPM', icon: 'music_note', unit: 'BPM', inverted: false }
};

const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

/**
 * Assign each run metric a base color that is not already used by the page.
 * The song's BPM shares the cadence color, as both are measured per minute and meant to be compared.
 */
export function getMetricColors(excludedColors: string[]): MetricColors {
	const [pace, distance, heartRate, cadence] = BASE_COLORS.filter(
		(color) => !excludedColors.includes(color)
	);
	if (!pace || !distance || !heartRate || !cadence) {
		throw new Error('At least four meter colors must remain after excluding page colors');
	}
	return { pace, distance, heartRate, cadence, bpm: cadence };
}

const isFiniteNumber = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

/**
 * Min/max of the given values. With `trim`, that share of values is cut off at both ends
 * (as quantiles), so single outliers don't flatten everything else.
 */
export function getRange(values: Iterable<number | null | undefined>, trim = 0): MetricRange {
	const sorted = [...values].filter(isFiniteNumber).sort((a, b) => a - b);
	if (sorted.length === 0) throw new Error('No valid values available for metric range');
	return { min: quantileSorted(sorted, trim)!, max: quantileSorted(sorted, 1 - trim)! };
}

/**
 * A d3 scale mapping `range` onto `output` (clamped), flipped for metrics where lower is
 * better. If all values are equal, everything maps to the "best" end.
 */
export function metricScale(range: MetricRange, output: [number, number], inverted = false) {
	const [low, high] = inverted ? [output[1], output[0]] : output;
	return range.min === range.max
		? () => output[1]
		: scaleLinear().domain([range.min, range.max]).range([low, high]).clamp(true);
}

export const isBest = (value: number | null, range: MetricRange, inverted = false) =>
	value !== null && range.min !== range.max && value === (inverted ? range.min : range.max);

/** The metric key of the `[data-metric-key]` element under the pointer, if any. */
export function getHoveredMetric(target: EventTarget | null): MetricKey | null {
	if (!(target instanceof Element)) return null;
	const key = target.closest<HTMLElement | SVGElement>('[data-metric-key]')?.dataset.metricKey;
	return METRIC_KEYS.find((metricKey) => metricKey === key) ?? null;
}

export function formatPace(paceMinPerKm: number | null) {
	if (paceMinPerKm === null) return '–';
	const totalSeconds = Math.round(paceMinPerKm * 60);
	return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

/** A pace difference in s/km with its sign, e.g. "-0:12" (faster) or "+1:05" (slower). */
export function formatPaceChange(deltaSecondsPerKm: number) {
	const totalSeconds = Math.round(Math.abs(deltaSecondsPerKm));
	const sign = totalSeconds === 0 ? '±' : deltaSecondsPerKm < 0 ? '-' : '+';
	return `${sign}${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

/** Song energy (0 to 1) as a percentage, e.g. "72 %". */
export const formatEnergy = (energy: number | null) =>
	energy === null ? '–' : `${Math.round(energy * 100)} %`;

export type SortDirection = 'asc' | 'desc';

/** Sort by a numeric/string value (missing values last, ties by label) and take the first `limit`. */
export function sortAndLimit<T extends { label: string }>(
	items: T[],
	getValue: ((item: T) => number | string | null) | null,
	direction: SortDirection = 'asc',
	limit: number | null = null
) {
	const factor = direction === 'asc' ? 1 : -1;
	const ordered = getValue
		? [...items].sort((itemA, itemB) => {
				const valueA = getValue(itemA);
				const valueB = getValue(itemB);
				if (valueA === null) return valueB === null ? 0 : 1;
				if (valueB === null) return -1;
				const diff =
					typeof valueA === 'string' && typeof valueB === 'string'
						? valueA.localeCompare(valueB)
						: Number(valueA) - Number(valueB);
				return diff * factor || itemA.label.localeCompare(itemB.label);
			})
		: items;
	return limit === null ? ordered : ordered.slice(0, Math.max(0, Math.floor(limit)));
}
