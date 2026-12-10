<script lang="ts">
	import { METRICS, getMetricColors, type MetricKey } from '#lib/metrics.ts';

	let {
		color,
		tileColor,
		metrics = ['pace', 'distance', 'heartRate', 'cadence'],
		icons = {},
		title = 'Farben der Kennzahlen'
	}: {
		/** The grid's page color and tile color: the metric colors avoid both, as in the grid. */
		color: string;
		tileColor: string;
		metrics?: MetricKey[];
		/** Icons to use instead of the metrics' own, e.g. as a tile shows them. */
		icons?: Partial<Record<MetricKey, string>>;
		/** Read by screen readers only. */
		title?: string;
	} = $props();

	const colors = $derived(getMetricColors([color, tileColor]));
</script>

<ul class="metric-legend" aria-label={title}>
	{#each metrics as key (key)}
		<li style:--metric-color={colors[key]}>
			{#if METRICS[key].iconUrl && !icons[key]}
				<span
					class="metric-icon image-icon"
					style:--icon-url={`url("${METRICS[key].iconUrl}")`}
					aria-hidden="true"
				></span>
			{:else}
				<span class="material-symbols-outlined metric-icon" aria-hidden="true">
					{icons[key] ?? METRICS[key].icon}
				</span>
			{/if}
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

	/* An image icon, colored like the text. */
	.image-icon {
		width: 1.25rem;
		height: 1.25rem;
		background: currentColor;
		mask: var(--icon-url) center / contain no-repeat;
	}
</style>
