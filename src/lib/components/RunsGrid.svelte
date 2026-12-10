<script lang="ts">
	import type { PageId } from './ShowMoreTile.svelte';
	import TileGrid from './TileGrid.svelte';
	import RunTile from './RunTile.svelte';
	import { olympiaparkRuns, type RunItem, type RunMilestone, type RunSummary } from '#lib/runs.ts';
	import {
		getMetricColors,
		getRange,
		sortAndLimit,
		type SortDirection
	} from '#lib/metrics.ts';

	type SortKey = 'date' | 'label' | keyof RunSummary;

	let {
		moreLink,
		runs = olympiaparkRuns,
		ids,
		selectedId = $bindable(null),
		hoveredId = $bindable(null),
		activeRun = $bindable(undefined),
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		showDistanceBestMarker = true,
		sortBy = null,
		sortDirection = 'asc',
		limit = null,
		layout = 'grid',
		descriptions = {},
		milestones = {}
	}: {
		/** Runs (or laps) to show; defaults to all Olympiapark runs. */
		runs?: RunItem[];
		/** Show only these runs, in this order. */
		ids?: string[];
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
		/** `grid`: tiles with metric bars; `list`: route tiles with date and distance beside them. */
		layout?: 'grid' | 'list';
		/** Extra text per run id, shown under date and distance in the `list` layout. */
		descriptions?: Record<string, string>;
		/** Badges per run id, e.g. the first run over 10 km. */
		milestones?: Record<string, RunMilestone[]>;
		/** Adds a last tile linking to this page ("Mehr anzeigen"). */
		moreLink?: PageId;
	} = $props();

	const shownRuns = $derived(
		ids ? ids.flatMap((id) => runs.find((run) => run.id === id) ?? []) : runs
	);

	const formatDate = (value: string) =>
		new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' }).format(
			new Date(value)
		);

	function getSortValue(run: RunItem, key: SortKey) {
		if (key === 'label') return run.label;
		if (key === 'date') return Date.parse(run.startTime);
		return run.summary[key];
	}

	const visibleRuns = $derived(
		sortAndLimit(shownRuns, sortBy && ((run) => getSortValue(run, sortBy)), sortDirection, limit)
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
	{moreLink}
	items={visibleRuns}
	bind:selectedId
	bind:hoveredId
	bind:activeItem={activeRun}
	{color}
	{tileColor}
	{layout}
>
	{#snippet tile(run, tileProps)}
		{#if layout === 'list'}
			<div class="run-row">
				<div class="run-row-tile">
					<RunTile
						{run}
						{metricRanges}
						{metricColors}
						{showDistanceBestMarker}
						showMetrics={false}
						{...tileProps}
					/>
				</div>
				<div class="run-row-text">
					<strong>{formatDate(run.startTime)}</strong>
					<span>{run.summary.distance.toFixed(1).replace('.', ',')} km</span>
					{#if descriptions[run.id]}
						<p>{descriptions[run.id]}</p>
					{/if}
				</div>
			</div>
		{:else}
			<RunTile
				{run}
				{metricRanges}
				{metricColors}
				{showDistanceBestMarker}
				milestones={milestones[run.id]}
				{...tileProps}
			/>
		{/if}
	{/snippet}
</TileGrid>

<style>
	.run-row {
		display: grid;
		grid-template-columns: var(--run-row-tile-size, 7rem) minmax(0, 1fr);
		align-items: start;
		gap: 1rem;
	}

	.run-row-tile {
		width: var(--run-row-tile-size, 7rem);
	}

	.run-row-text {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.95rem;
	}
</style>
