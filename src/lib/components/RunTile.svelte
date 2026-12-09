<script lang="ts">
	import type { RunItem } from '#lib/runs.ts';
	import type { TileProps } from './TileGrid.svelte';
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
</script>

<button
	type="button"
	class="run-tile"
	class:selected
	class:metric-preview={previewMetric !== null}
	aria-label={`${run.label}: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}${selected ? ', ausgewählt' : ''}`}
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

	<div class="overlay">
		{#if metrics.length > 0}
			<div
				class="metrics"
				role="img"
				aria-label={`Durchschnittswerte: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}`}
			>
				{#each metrics as metric (metric.label)}
					<div
						class="metric"
						class:previewed={previewMetric === metric.key}
						data-metric-key={metric.key}
						title={`${metric.label}: ${metric.accessibleValue}${metric.isBest ? ' (bester Wert dieser Kategorie)' : ''}`}
					>
						<span
							class="meter"
							style:--meter-height={`${metric.height}%`}
							style:--metric-color={metric.color}
						>
							<span class="metric-value-group">
								<span class="metric-value">{metric.value}</span>
								{#if metric.isBest}
									<span class="material-symbols-outlined best-icon" aria-hidden="true"> star </span>
								{/if}
							</span>
							<span class="material-symbols-outlined metric-icon" aria-hidden="true">
								{metric.icon}
							</span>
						</span>
					</div>
				{/each}
			</div>
		{/if}
	</div>

	{#if !selected}
		{#if bestMetrics.length > 0}
			<div class="best-metrics" aria-hidden="true">
				{#each bestMetrics as metric (metric.label)}
					<span class="best-metric" style:--best-metric-color={metric.color}>
						<span class="material-symbols-outlined" aria-hidden="true">{metric.icon}</span>
						<span class="material-symbols-outlined best-icon" aria-hidden="true">star</span>
					</span>
				{/each}
			</div>
		{/if}
		{#if !run.hasMusic}
			<div class="songs-badge" aria-hidden="true">
				<span class="material-symbols-outlined">music_off</span>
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

	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		color: var(--dark);
		opacity: 0;
		transition: opacity 0.15s ease 0.6s;
		pointer-events: none;
		text-align: left;
	}

	.run-tile:hover .overlay,
	.run-tile:focus-visible .overlay,
	.run-tile.selected .overlay,
	.run-tile.metric-preview .overlay {
		opacity: 1;
		transition-delay: 0s;
	}

	.run-tile.metric-preview .metric:not(.previewed) {
		visibility: hidden;
		transition-delay: 0s;
	}

	.metric {
		position: relative;
		min-width: 0;
		transition: visibility 0s linear 0.6s;
	}

	.metric.previewed {
		transition-delay: 0s;
	}

	.run-tile:hover .metric,
	.run-tile:focus-visible .metric,
	.run-tile.selected .metric,
	.run-tile.metric-preview .previewed {
		transition-delay: 0s;
	}

	.run-tile:not(:hover):not(:focus-visible):not(.selected) .metric:not(.previewed) {
		visibility: hidden;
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
	.run-tile:hover .songs-badge,
	.run-tile:focus-visible .songs-badge,
	.run-tile.metric-preview .songs-badge {
		display: none;
	}

	.songs-badge {
		position: absolute;
		z-index: 1;
		top: 0.35rem;
		right: 0.35rem;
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

	.best-metric .best-icon {
		font-size: 0.85rem;
	}

	.metrics {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		height: 100%;
		margin-top: 0.5rem;
	}

	.meter {
		display: flex;
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		flex-direction: column;
		justify-content: end;
		height: var(--meter-height);
		padding: 0.25rem 0.1rem;
		text-align: center;
	}

	.run-tile:hover .meter,
	.run-tile:focus-visible .meter,
	.run-tile.selected .meter {
		pointer-events: auto;
	}

	.meter::before {
		position: absolute;
		z-index: 0;
		inset: 0;
		background: var(--metric-color);
		content: '';
		transform: scaleY(0);
		transform-origin: bottom;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	.run-tile:hover .meter::before,
	.run-tile:focus-visible .meter::before,
	.run-tile.selected .meter::before,
	.run-tile.metric-preview .previewed .meter::before {
		transform: scaleY(1);
	}

	.metric:nth-child(2) .meter::before {
		transition-delay: 50ms;
	}

	.metric:nth-child(3) .meter::before {
		transition-delay: 100ms;
	}

	.metric:nth-child(4) .meter::before {
		transition-delay: 150ms;
	}

	.metric-value-group {
		position: absolute;
		z-index: 1;
		top: 100%;
		right: 0.1rem;
		left: 0.1rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.05rem;
		transition: top 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	.metric-value {
		font-size: clamp(0.6rem, 1rem, 1rem);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.best-icon {
		color: var(--dark);
		font-size: 0.8rem;
		font-variation-settings: 'FILL' 1;
		line-height: 1;
	}

	.run-tile:hover .metric-value-group,
	.run-tile:focus-visible .metric-value-group,
	.run-tile.selected .metric-value-group,
	.run-tile.metric-preview .previewed .metric-value-group {
		top: 0.25rem;
	}

	.metric:nth-child(2) .metric-value-group {
		transition-delay: 50ms;
	}

	.metric:nth-child(3) .metric-value-group {
		transition-delay: 100ms;
	}

	.metric:nth-child(4) .metric-value-group {
		transition-delay: 150ms;
	}

	.metric-icon {
		position: relative;
		z-index: 1;
		font-size: 1.1rem;
		line-height: 1;
		font-variation-settings: 'FILL' 1;
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	.run-tile:hover .metric-icon,
	.run-tile:focus-visible .metric-icon,
	.run-tile.selected .metric-icon,
	.run-tile.metric-preview .previewed .metric-icon {
		opacity: 1;
		transition-delay: 75ms;
	}

	.metric:nth-child(2) .metric-icon {
		transition-delay: 125ms;
	}

	.metric:nth-child(3) .metric-icon {
		transition-delay: 175ms;
	}

	.metric:nth-child(4) .metric-icon {
		transition-delay: 225ms;
	}

	@media (prefers-reduced-motion: reduce) {
		.overlay,
		.metric,
		.meter::before,
		.metric-value-group,
		.metric-icon {
			transition: none;
		}

		.run-tile:hover .meter::before,
		.run-tile:focus-visible .meter::before,
		.run-tile.selected .meter::before,
		.run-tile.metric-preview .previewed .meter::before {
			transform: scaleY(1);
		}

		.run-tile:hover .metric-value-group,
		.run-tile:focus-visible .metric-value-group,
		.run-tile.selected .metric-value-group,
		.run-tile.metric-preview .previewed .metric-value-group {
			top: 0.25rem;
		}

		.metric-icon {
			opacity: 1;
		}
	}
</style>
