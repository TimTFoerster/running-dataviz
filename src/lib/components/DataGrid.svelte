<script lang="ts">
	import RunTile from './RunTile.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
	import { runTracks } from '#lib/runTracks.ts';
	import { BASE_COLORS } from '#lib/constants.js';

	interface RunMetrics {
		avg_pace_min_km: number | null;
		distance_km: number;
		avg_heart_rate: number;
		avg_cadence_spm: number;
		play_count?: number;
	}

	interface RunAnalysis {
		run_id: string;
		start_time?: string;
		summary: RunMetrics;
		songs_played?: unknown[];
	}

	interface RunData {
		id: string;
		label?: string;
		svg: string;
		image?: string;
		analysis?: RunAnalysis;
		hasMusic: boolean;
		avgPaceDelta?: number | null;
	}

	type SortKey = 'date' | 'avgPaceDelta' | 'label' | keyof RunMetrics;
	type SortDirection = 'asc' | 'desc';
	type MetricKey = 'pace' | 'distance' | 'heartRate' | 'cadence';

	const analysisByRunId = new Map(
		(runsAnalysis as RunAnalysis[]).map((analysis) => [analysis.run_id, analysis])
	);
	const defaultRuns: RunData[] = runTracks.map(({ id, svg }) => ({
		id,
		svg,
		analysis: analysisByRunId.get(id),
		hasMusic: Boolean(analysisByRunId.get(id)?.songs_played?.length)
	}));

	let {
		selectedRunId,
		onSelectRun,
		onHoverRun,
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		showDistanceBestMarker = true,
		runs = defaultRuns,
		sortBy = null,
		sortDirection = 'asc',
		limit = null
	}: {
		selectedRunId: string | null;
		onSelectRun: (id: string) => void;
		onHoverRun: (id: string | null) => void;
		color?: string;
		tileColor?: string;
		showDistanceBestMarker?: boolean;
		runs?: RunData[];
		sortBy?: SortKey | null;
		sortDirection?: SortDirection;
		limit?: number | null;
	} = $props();

	let hoveredRunId = $state<string | null>(null);
	let hoveredMetric = $state<MetricKey | null>(null);

	function handleHoverRun(id: string | null) {
		hoveredRunId = id;
		if (!id) hoveredMetric = null;
		onHoverRun(id);
	}

	function getSortValue(item: RunData, key: SortKey): number | string | null {
		if (key === 'label') {
			return item.label ?? null;
		}

		if (key === 'avgPaceDelta') {
			return typeof item.avgPaceDelta === 'number' && Number.isFinite(item.avgPaceDelta)
				? item.avgPaceDelta
				: null;
		}

		if (!item.analysis) return null;

		if (key === 'date') {
			if (!item.analysis.start_time) return null;
			const timestamp = Date.parse(item.analysis.start_time);
			return Number.isFinite(timestamp) ? timestamp : null;
		}

		const value = item.analysis.summary[key];
		return typeof value === 'number' && Number.isFinite(value) ? value : null;
	}

	const sortedRuns = $derived.by(() => {
		const orderedRuns = sortBy
			? [...runs].sort((itemA, itemB) => {
					const valueA = getSortValue(itemA, sortBy);
					const valueB = getSortValue(itemB, sortBy);

					if (valueA === null) return valueB === null ? 0 : 1;
					if (valueB === null) return -1;

					const direction = sortDirection === 'asc' ? 1 : -1;

					if (typeof valueA === 'string' && typeof valueB === 'string') {
						return valueA.localeCompare(valueB) * direction;
					}

					const diff = (Number(valueA) - Number(valueB)) * direction;
					if (diff !== 0) return diff;

					// Tie-breaker by label (useful for songs with equal avgPaceDelta)
					if (itemA.label && itemB.label) {
						return itemA.label.localeCompare(itemB.label);
					}
					return 0;
				})
			: runs;

		return limit === null ? orderedRuns : orderedRuns.slice(0, Math.max(0, Math.floor(limit)));
	});

	const metricRange = (key: keyof RunMetrics) => {
		const values = runs.flatMap((run) => {
			const summary = run.analysis?.summary;
			const value =
				key === 'distance_km' ? (summary?.play_count ?? summary?.distance_km) : summary?.[key];
			return typeof value === 'number' && Number.isFinite(value) ? [value] : [];
		});

		if (values.length === 0) {
			throw new Error(`No valid values available for metric ${key}`);
		}

		return { min: Math.min(...values), max: Math.max(...values) };
	};

	const metricRanges = $derived({
		avg_pace_min_km: metricRange('avg_pace_min_km'),
		distance_km: metricRange('distance_km'),
		avg_heart_rate: metricRange('avg_heart_rate'),
		avg_cadence_spm: metricRange('avg_cadence_spm')
	});

	const metricColors = $derived.by(() => {
		const availableColors = BASE_COLORS.filter(
			(baseColor) => baseColor !== color && baseColor !== tileColor
		);
		const [pace, distance, heartRate, cadence] = availableColors;

		if (!pace || !distance || !heartRate || !cadence) {
			throw new Error('At least four meter colors must remain after excluding page colors');
		}

		return { pace, distance, heartRate, cadence };
	});
</script>

<section class="runs-grid" style:--grid-color={color} style:--tile-color={tileColor}>
	{#each sortedRuns as run (run.id)}
		<RunTile
			{run}
			{metricRanges}
			{metricColors}
			{tileColor}
			{showDistanceBestMarker}
			selected={selectedRunId === run.id}
			onSelect={onSelectRun}
			onHover={handleHoverRun}
			onHoverMetric={(metric: MetricKey | null) => (hoveredMetric = metric)}
			previewMetric={hoveredRunId !== run.id ? hoveredMetric : null}
		/>
	{/each}
</section>

<style>
	.runs-grid {
		display: grid;
		grid-auto-rows: var(--item-size);
		gap: var(--grid-gap);
		background-color: var(--grid-color);

        /* width: fit-content; */
        /*  max-width: 100%; */
		/* grid-template-columns: repeat(auto-fit, var(--item-size)); */

		/* Calculate how many items + gaps fit inside 100cqw (container width) */
		--cols: max(
			1,
			round(down, (100cqw + var(--grid-gap)) / (var(--item-size) + var(--grid-gap)))
		);
		/* Snap the width strictly to the calculated column count */
		width: calc(var(--cols) * var(--item-size) + (var(--cols) - 1) * var(--grid-gap));

		grid-template-columns: repeat(var(--cols), var(--item-size));
	}
</style>