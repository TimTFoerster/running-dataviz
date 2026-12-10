<script lang="ts">
	import { METRICS, getMetricColors, type RunMetricKey } from '#lib/metrics.ts';

	let {
		color,
		tileColor,
		metrics = ['pace', 'distance', 'heartRate', 'cadence'],
		title = 'Farben der Kennzahlen'
	}: {
		/** The grid's page color and tile color: the metric colors avoid both, as in the grid. */
		color: string;
		tileColor: string;
		metrics?: RunMetricKey[];
		/** Read by screen readers only. */
		title?: string;
	} = $props();

	const colors = $derived(getMetricColors([color, tileColor]));
</script>

<ul class="metric-legend" aria-label={title}>
	{#each metrics as key (key)}
		<li style:--metric-color={colors[key]}>
			<span class="material-symbols-outlined metric-icon" aria-hidden="true">{METRICS[key].icon}</span>
			<span>{METRICS[key].label} ({METRICS[key].unit})</span>
		</li>
	{/each}
</ul>

<style>
	.metric-legend {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0.5rem;
		background: var(--metric-color);
		color: var(--dark);
		font-size: 1rem;
	}

	.material-symbols-outlined {
		font-size: 1.25rem;
	}

    .metric-icon {
        font-variation-settings: 'FILL' 1;
    }
</style>
