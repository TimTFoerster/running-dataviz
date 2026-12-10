<script lang="ts">
	import type { RunItem, RunMilestone } from '#lib/runs.ts';
	import type { TileProps } from './TileGrid.svelte';
	import MeterBars from './MeterBars.svelte';
	import {
		METRICS,
		formatPace,
		getHoveredMetric,
		isBest,
		metricScale,
		type MetricColors,
		type RunMetricKey,
		type MetricRange
	} from '#lib/metrics.ts';

	let {
		run,
		metricRanges,
		metricColors,
		showDistanceBestMarker = true,
		showMetrics = true,
		milestones = [],
		selected,
		previewMetric = null,
		onSelect,
		onHover,
		onHoverMetric
	}: TileProps & {
		run: RunItem;
		metricRanges: Record<RunMetricKey, MetricRange>;
		metricColors: MetricColors;
		showDistanceBestMarker?: boolean;
		/** Show the metric bars on hover and the best-value badges; off for a route-only tile. */
		showMetrics?: boolean;
		/** Distances reached on this run, shown as badges. */
		milestones?: RunMilestone[];
	} = $props();

	/** Meter heights in %: the worst value gets a stub of 20 %, the best fills the tile. */
	const MIN_METER = 20;
	const meterHeight = (value: number | null, key: RunMetricKey) =>
		value === null
			? MIN_METER
			: metricScale(metricRanges[key], [MIN_METER, 100], METRICS[key].inverted)(value);

	const metrics = $derived.by(() => {
		const { pace, distance, heartRate, cadence } = run.summary;
		const formattedPace = formatPace(pace);
		const values: Record<
			RunMetricKey,
			{ value: number | null; display: string; accessible: string }
		> = {
			pace: {
				value: pace,
				display: formattedPace,
				accessible: pace === null ? 'nicht verfügbar' : `${formattedPace} min/km`
			},
			distance: {
				value: distance,
				display: distance.toFixed(1).replace('.', ','),
				accessible: `${distance.toFixed(1)} Kilometer`
			},
			heartRate: {
				value: heartRate,
				display: `${Math.round(heartRate)}`,
				accessible: `${Math.round(heartRate)} bpm`
			},
			cadence: {
				value: cadence,
				display: `${Math.round(cadence)}`,
				accessible: `${Math.round(cadence)} Schritte pro Minute`
			}
		};

		return (Object.keys(values) as RunMetricKey[]).map((key) => {
			const { value, display, accessible } = values[key];
			const best = isBest(value, metricRanges[key], METRICS[key].inverted);
			return {
				key,
				label: METRICS[key].label,
				icon: METRICS[key].icon,
				value: display,
				accessibleValue: accessible,
				height: meterHeight(value, key),
				isBest: key === 'distance' ? showDistanceBestMarker && best : best,
				color: metricColors[key]
			};
		});
	});

	const bestMetrics = $derived(metrics.filter((metric) => metric.isBest));
	const milestoneText = $derived(
		milestones.length > 0 ? `, ${milestones.map((m) => m.description).join(', ')}` : ''
	);
</script>

<button
	type="button"
	class="run-tile meter-tile"
	class:selected
	class:metric-preview={previewMetric !== null}
	aria-label={`${run.label}: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}${milestoneText}${selected ? ', ausgewählt' : ''}`}
	aria-pressed={selected}
	onclick={() => onSelect(run.id)}
	onpointerenter={() => onHover(run.id)}
	onpointermove={(event) => onHoverMetric(getHoveredMetric(event.target))}
	onpointerleave={() => onHover(null)}
	onfocus={() => onHover(run.id)}
	onblur={() => onHover(null)}
>
	<div class="track">
		{@html run.svg}
	</div>

	{#if showMetrics}
		<MeterBars meters={metrics} {previewMetric} />
	{/if}

	{#if !selected}
		{#if showMetrics && bestMetrics.length > 0}
			<div class="best-metrics" aria-hidden="true">
				{#each bestMetrics as metric (metric.label)}
					<span class="best-metric" style:--best-metric-color={metric.color}>
						<span class="material-symbols-outlined" aria-hidden="true">{metric.icon}</span>
						<span class="material-symbols-outlined best-icon" aria-hidden="true">star</span>
					</span>
				{/each}
			</div>
		{/if}
		{#if (showMetrics && milestones.length > 0) || !run.hasMusic}
			<div class="top-right-badges" aria-hidden="true">
				{#if showMetrics}
					{#each milestones as milestone (milestone.key)}
						<span
							class="best-metric milestone"
							style:--best-metric-color={metricColors[milestone.metric]}
							title={milestone.description}
						>
							<span class="material-symbols-outlined" aria-hidden="true">
								{METRICS[milestone.metric].icon}
							</span>
							{milestone.label}
						</span>
					{/each}
				{/if}
				{#if !run.hasMusic}
					<span class="songs-badge">
						<span class="material-symbols-outlined">music_off</span>
					</span>
				{/if}
			</div>
		{/if}
	{/if}
</button>

<style>
	.run-tile {
		position: relative;
		aspect-ratio: 1 / 1;
		width: 100%;
		padding: 0;
		border: 0;
		background-color: var(--tile-color);
		overflow: hidden;
		cursor: pointer;
		font: inherit;
	}

	.run-tile.selected {
		outline: 3px solid var(--light);
		outline-offset: 0px;
		z-index: 1;
	}

	.track {
		width: 100%;
		height: 100%;
	}

	.track :global(.route-svg) {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--light);
	}

	.track :global(.route-svg .overlap-layer) {
		mix-blend-mode: normal;
	}

	.track :global(.route-svg .pace-segment) {
		stroke-width: 0.5rem;
		stroke-linecap: round;
	}

	.best-metrics {
		position: absolute;
		z-index: 1;
		top: 0.35rem;
		left: 0.35rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem;
		pointer-events: none;
	}

	.run-tile:hover .best-metrics,
	.run-tile:focus-visible .best-metrics,
	.run-tile.metric-preview .best-metrics,
	.run-tile:hover .top-right-badges,
	.run-tile:focus-visible .top-right-badges,
	.run-tile.metric-preview .top-right-badges {
		display: none;
	}

	.top-right-badges {
		position: absolute;
		z-index: 1;
		top: 0.35rem;
		right: 0.35rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.2rem;
		pointer-events: none;
	}

	.songs-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.15rem 0.25rem;
		background: var(--silver);
		color: var(--dark);
		font-size: 0.9rem;
		line-height: 1;
		pointer-events: none;
	}

	.songs-badge .material-symbols-outlined {
		font-size: 1rem;
		font-variation-settings: 'FILL' 1;
	}

	.best-metric {
		display: flex;
		align-items: center;
		gap: 0.1rem;
		padding: 0.15rem 0.25rem;
		background: var(--best-metric-color);
		color: var(--dark);
		font-size: 0.9rem;
		line-height: 1;
	}

	.best-metric .material-symbols-outlined {
		font-size: 1rem;
		font-variation-settings: 'FILL' 1;
	}

	.milestone {
		gap: 0.2rem;
		font-size: 0.8rem;
		white-space: nowrap;
	}

	.best-metric .best-icon {
		font-size: 0.85rem;
	}
</style>
