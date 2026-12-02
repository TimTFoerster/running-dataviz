<script lang="ts">
	interface RunData {
		id: string;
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

	let {
		run,
		selected,
		onSelect,
		onHover
	}: {
		run: RunData;
		selected: boolean;
		onSelect: (id: string) => void;
		onHover: (id: string | null) => void;
	} = $props();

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
				height: Math.max(0, Math.min(100, ((12 - summary.avg_pace_min_km) / 8) * 100)),
				color: 'var(--orange)'
			},
			{
				label: 'Distanz',
				value: `${summary.distance_km.toFixed(1).replace('.', ',')} km`,
				accessibleValue: `${summary.distance_km.toFixed(1)} Kilometer`,
				icon: 'route',
				height: Math.max(0, Math.min(100, (summary.distance_km / 10) * 100)),
				color: 'var(--yellow)'
			},
			{
				label: 'Puls',
				value: `${Math.round(summary.avg_heart_rate)}`,
				accessibleValue: `${Math.round(summary.avg_heart_rate)} bpm`,
				icon: 'ecg_heart',
				height: Math.max(0, Math.min(100, (summary.avg_heart_rate / 200) * 100)),
				color: 'var(--blue)'
			},
			{
				label: 'Kadenz',
				value: `${Math.round(summary.avg_cadence_spm)}`,
				accessibleValue: `${Math.round(summary.avg_cadence_spm)} Schritte pro Minute`,
				icon: 'steps',
				height: Math.max(0, Math.min(100, (summary.avg_cadence_spm / 200) * 100)),
				color: 'var(--violet)'
			}
		];
	});
</script>

<button
	type="button"
	class="run-tile"
	class:selected
	aria-label={`Lauf ${run.id}${metrics.length > 0 ? `: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}` : ''}${selected ? ', ausgewählt' : ''}`}
	aria-pressed={selected}
	onclick={() => onSelect(run.id)}
	onpointerenter={() => onHover(run.id)}
	onpointerleave={() => onHover(null)}
	onfocus={() => onHover(run.id)}
	onblur={() => onHover(null)}
>
	<div class="track">
		{@html run.svg}
	</div>

	<div class="overlay">
		<span>{run.id}</span>
		{#if metrics.length > 0}
			<div
				class="metrics"
				role="img"
				aria-label={`Durchschnittswerte: ${metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')}`}
			>
				{#each metrics as metric (metric.label)}
					<div class="metric" title={`${metric.label}: ${metric.accessibleValue}`}>
						<span class="metric-value">{metric.value}</span>
						<span class="meter">
							<span
								class="meter-fill"
								style:height={`${metric.height}%`}
								style:--metric-color={metric.color}
							></span>
						</span>
						<span class="material-symbols-outlined metric-icon" aria-hidden="true">
							{metric.icon}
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
		background-color: var(--green);
		overflow: hidden;
		cursor: pointer;
		font: inherit;
	}

	.run-tile.selected {
		outline: 3px solid var(--light);
		outline-offset: -3px;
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

	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 0.75rem;
		background: rgba(0, 0, 0, 0.55);
		color: var(--light);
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
		gap: 0.2rem;
		height: 5.5rem;
		margin-top: 0.5rem;
	}

	.metric {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		gap: 0.15rem;
		min-width: 0;
		text-align: center;
	}

	.metric-value {
		font-size: clamp(0.6rem, 0.7vw, 0.7rem);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.metric-icon {
		font-size: 1.1rem;
		line-height: 1;
	}

	.meter {
		display: flex;
		align-items: end;
		min-height: 0;
		background: rgba(255, 255, 255, 0.2);
	}

	.meter-fill {
		display: block;
		width: 100%;
		background: var(--metric-color);
	}
</style>
