<script lang="ts">
	import TileGrid from './TileGrid.svelte';
	import RunTile from './RunTile.svelte';
	import { olympiaparkRuns, type RunItem, type RunSummary } from '#lib/runs.ts';
	import { getMetricColors, getRange, sortAndLimit, type SortDirection } from '#lib/metrics.ts';

	type SortKey = 'date' | 'label' | keyof RunSummary;

	let {
		runs = olympiaparkRuns,
		selectedId = $bindable(null),
		hoveredId = $bindable(null),
		activeRun = $bindable(undefined),
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		showDistanceBestMarker = true,
		sortBy = null,
		sortDirection = 'asc',
		limit = null
	}: {
		/** Runs (or laps) to show; defaults to all Olympiapark runs. */
		runs?: RunItem[];
		selectedId?: string | null;
		hoveredId?: string | null;
		/** The hovered run, or else the selected one. */
		activeRun?: RunItem | undefined;
		color?: string;
		tileColor?: string;
		showDistanceBestMarker?: boolean;
		sortBy?: SortKey | null;
		sortDirection?: SortDirection;
		limit?: number | null;
	} = $props();

	function getSortValue(run: RunItem, key: SortKey) {
		if (key === 'label') return run.label;
		if (key === 'date') return Date.parse(run.startTime);
		return run.summary[key];
	}

	const visibleRuns = $derived(
		sortAndLimit(runs, sortBy && ((run) => getSortValue(run, sortBy)), sortDirection, limit)
	);

	// Meter heights and "best" markers compare against all runs, not only the visible ones.
	const metricRanges = $derived({
		pace: getRange(runs.map((run) => run.summary.pace)),
		distance: getRange(runs.map((run) => run.summary.distance)),
		heartRate: getRange(runs.map((run) => run.summary.heartRate)),
		cadence: getRange(runs.map((run) => run.summary.cadence))
	});

	const metricColors = $derived(getMetricColors([color, tileColor]));
</script>

<TileGrid
	items={visibleRuns}
	bind:selectedId
	bind:hoveredId
	bind:activeItem={activeRun}
	{color}
	{tileColor}
>
	{#snippet tile(run, tileProps)}
		<RunTile {run} {metricRanges} {metricColors} {showDistanceBestMarker} {...tileProps} />
	{/snippet}
</TileGrid>
