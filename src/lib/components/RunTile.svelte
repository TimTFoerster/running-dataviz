<script lang="ts">
	interface RunData {
		id: string;
		label?: string;
		svg: string;
		analysis?: {
			summary: {
				avg_pace_min_km: number;
				distance_km: number;
				avg_heart_rate: number;
				avg_cadence_spm: number;
			};
		};
	}

	interface MetricRange {
		min: number;
		max: number;
	}

	let {
		run,
		metricRanges,
		tileColor = 'var(--green)',
		selected,
		onSelect,
		onHover
	}: {
		run: RunData;
		tileColor?: string;
		metricRanges: {
			avg_pace_min_km: MetricRange;
			distance_km: MetricRange;
			avg_heart_rate: MetricRange;
			avg_cadence_spm: MetricRange;
		};
		selected: boolean;
		onSelect: (id: string) => void;
		onHover: (id: string | null) => void;
	} = $props();

	const meterHeight = (value: number, range: MetricRange, inverted = false) => {
		const normalized = range.max === range.min ? 1 : (value - range.min) / (range.max - range.min);
		const relativeHeight = inverted ? 1 - normalized : normalized;
		return 20 + Math.max(0, Math.min(1, relativeHeight)) * 80;
	};

	const metrics = $derived.by(() => {
		if (!run.analysis) return [];

		const summary = run.analysis.summary;
		const paceSeconds = Math.round(summary.avg_pace_min_km * 60);
		const pace = `${Math.floor(paceSeconds / 60)}:${String(paceSeconds % 60).padStart(2, '0')}`;

		return [
			{
				label: 'Pace',
				value: pace,
				accessibleValue: `${pace} min/km`,
				icon: 'speed',
				height: meterHeight(summary.avg_pace_min_km, metricRanges.avg_pace_min_km, true),
				color: 'var(--orange)'
			},
			{
				label: 'Distanz',
				value: summary.distance_km.toFixed(1).replace('.', ','),
				accessibleValue: `${summary.distance_km.toFixed(1)} Kilometer`,
				icon: 'route',
				height: meterHeight(summary.distance_km, metricRanges.distance_km),
				color: 'var(--yellow)'
			},
			{
				label: 'Puls',
				value: `${Math.round(summary.avg_heart_rate)}`,
				accessibleValue: `${Math.round(summary.avg_heart_rate)} bpm`,
				icon: 'ecg_heart',
				height: meterHeight(summary.avg_heart_rate, metricRanges.avg_heart_rate),
				color: 'var(--dark-green)'
			},
			{
				label: 'Kadenz',
				value: `${Math.round(summary.avg_cadence_spm)}`,
				accessibleValue: `${Math.round(summary.avg_cadence_spm)} Schritte pro Minute`,
				icon: 'steps',
				height: meterHeight(summary.avg_cadence_spm, metricRanges.avg_cadence_spm),
				color: 'var(--violet)'
			}
		];
	});
</script>

<button
	type="button"
	class="run-tile"
	class:selected
	aria-label={`${run.label ?? `Lauf ${run.id}`}${metrics.length > 0 ? `: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}` : ''}${selected ? ', ausgewählt' : ''}`}
	aria-pressed={selected}
	onclick={() => onSelect(run.id)}
	onpointerenter={() => onHover(run.id)}
	onpointerleave={() => onHover(null)}
	onfocus={() => onHover(run.id)}
	onblur={() => onHover(null)}
	style:--tile-color={tileColor}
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
					<div class="metric" title={`${metric.label}: ${metric.accessibleValue}`}>
						<span
							class="meter"
							style:--meter-height={`${metric.height}%`}
							style:--metric-color={metric.color}
						>
							<span class="metric-value">{metric.value}</span>
							<span class="material-symbols-outlined metric-icon" aria-hidden="true">
								{metric.icon}
							</span>
						</span>
					</div>
				{/each}
			</div>
		{/if}
	</div>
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
		transition: opacity 0.15s ease;
		pointer-events: none;
		text-align: left;
	}

	.run-tile:hover .overlay,
	.run-tile:focus-visible .overlay,
	.run-tile.selected .overlay {
		opacity: 1;
	}

	.metrics {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		height: 100%;
		margin-top: 0.5rem;
	}

	.metric {
		position: relative;
		min-width: 0;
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

	.meter::before {
		position: absolute;
		z-index: 0;
		inset: 0;
		background: var(--metric-color);
		content: '';
		transform: scaleY(0);
		transform-origin: bottom;
	}

	.run-tile:hover .meter::before,
	.run-tile:focus-visible .meter::before,
	.run-tile.selected .meter::before {
		animation: meter-rise 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	.metric:nth-child(2) .meter::before {
		animation-delay: 50ms;
	}

	.metric:nth-child(3) .meter::before {
		animation-delay: 100ms;
	}

	.metric:nth-child(4) .meter::before {
		animation-delay: 150ms;
	}

	.metric-value {
		position: absolute;
		z-index: 1;
		top: 0.25rem;
		right: 0.1rem;
		left: 0.1rem;
		font-size: clamp(0.6rem, 1rem, 1rem);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.run-tile:hover .metric-value,
	.run-tile:focus-visible .metric-value,
	.run-tile.selected .metric-value {
		animation: metric-value-rise 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both;
	}

	.metric:nth-child(2) .metric-value {
		animation-delay: 50ms;
	}

	.metric:nth-child(3) .metric-value {
		animation-delay: 100ms;
	}

	.metric:nth-child(4) .metric-value {
		animation-delay: 150ms;
	}

	.metric-icon {
		position: relative;
		z-index: 1;
		font-size: 1.1rem;
		line-height: 1;
		font-variation-settings: 'FILL' 1;
		opacity: 0;
	}

	.run-tile:hover .metric-icon,
	.run-tile:focus-visible .metric-icon,
	.run-tile.selected .metric-icon {
		animation: metric-icon-fade-in 0.2s ease 75ms both;
	}

	.metric:nth-child(2) .metric-icon {
		animation-delay: 125ms;
	}

	.metric:nth-child(3) .metric-icon {
		animation-delay: 175ms;
	}

	.metric:nth-child(4) .metric-icon {
		animation-delay: 225ms;
	}

	@keyframes meter-rise {
		to {
			transform: scaleY(1);
		}
	}

	@keyframes metric-value-rise {
		from {
			top: 100%;
		}
		to {
			top: 0.25rem;
		}
	}

	@keyframes metric-icon-fade-in {
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.run-tile:hover .meter::before,
		.run-tile:focus-visible .meter::before,
		.run-tile.selected .meter::before {
			animation: none;
			transform: scaleY(1);
		}

		.run-tile:hover .metric-value,
		.run-tile:focus-visible .metric-value,
		.run-tile.selected .metric-value {
			animation: none;
			top: 0.25rem;
		}

		.metric-icon {
			opacity: 1;
		}
	}
</style>
