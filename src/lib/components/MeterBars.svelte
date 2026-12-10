<script lang="ts" module>
	/** One bar of a tile. */
	export interface Meter {
		key: string;
		label: string;
		/** Material Symbols name. */
		icon: string;
		/** Image drawn instead of `icon` (as a mask, in the text color). */
		iconUrl?: string;
		/** Text shown on the bar. */
		value: string;
		/** Value for screen readers and the tooltip, with its unit. */
		accessibleValue: string;
		/** Bar height in % of the tile. */
		height: number;
		color: string;
		isBest?: boolean;
	}
</script>

<script lang="ts">
	let {
		meters,
		previewMetric = null,
		ariaLabel = 'Durchschnittswerte'
	}: {
		meters: Meter[];
		/** Metric hovered in another tile: only its bar is shown here. */
		previewMetric?: string | null;
		ariaLabel?: string;
	} = $props();
</script>

<!--
	Bars along the bottom of a tile. They rise when the tile (any ancestor with the class
	`meter-tile`) is hovered, focused or `.selected`, and one bar shows alone when its
	metric is previewed (`.metric-preview` on the tile).
-->
<div class="overlay">
	{#if meters.length > 0}
		<div
			class="metrics"
			style:--meter-count={meters.length}
			role="img"
			aria-label={`${ariaLabel}: ${meters.map((meter) => `${meter.label} ${meter.accessibleValue}`).join(', ')}`}
		>
			{#each meters as meter (meter.key)}
				<div
					class="metric"
					class:previewed={previewMetric === meter.key}
					data-metric-key={meter.key}
					title={`${meter.label}: ${meter.accessibleValue}${meter.isBest ? ' (bester Wert dieser Kategorie)' : ''}`}
				>
					<span
						class="meter"
						class:has-best={meter.isBest}
						style:--meter-height={`${meter.height}%`}
						style:--metric-color={meter.color}
					>
						<span class="metric-value-group">
							<span class="metric-value">{meter.value}</span>
							{#if meter.isBest}
								<span class="material-symbols-outlined best-icon" aria-hidden="true">star</span>
							{/if}
						</span>
						{#if meter.iconUrl}
							<span
								class="metric-icon image-icon"
								style:--icon-url={`url("${meter.iconUrl}")`}
								aria-hidden="true"
							></span>
						{:else}
							<span class="material-symbols-outlined metric-icon" aria-hidden="true">
								{meter.icon}
							</span>
						{/if}
					</span>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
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

	:global(.meter-tile:hover) .overlay,
	:global(.meter-tile:focus-visible) .overlay,
	:global(.meter-tile.selected) .overlay,
	:global(.meter-tile.metric-preview) .overlay {
		opacity: 1;
		transition-delay: 0s;
	}

	:global(.meter-tile.metric-preview) .metric:not(.previewed) {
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

	:global(.meter-tile:hover) .metric,
	:global(.meter-tile:focus-visible) .metric,
	:global(.meter-tile.selected) .metric,
	:global(.meter-tile.metric-preview) .previewed {
		transition-delay: 0s;
	}

	:global(.meter-tile:not(:hover):not(:focus-visible):not(.selected)) .metric:not(.previewed) {
		visibility: hidden;
	}

	.metrics {
		display: grid;
		grid-template-columns: repeat(var(--meter-count), minmax(0, 1fr));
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
		align-items: center;
		height: var(--meter-height);
		/* Even at the lowest values, leave room for value, icon and the gap between them. */
		min-height: calc(0.5rem + var(--meter-font-size, 1rem) * 2.2 + 0.3rem);
		padding: 0.25rem 0.1rem;
		text-align: center;
	}

	/* The star under the value needs room as well. */
	.meter.has-best {
		min-height: calc(0.5rem + var(--meter-font-size, 1rem) * 2.2 + 1.15rem);
	}

	:global(.meter-tile:hover) .meter,
	:global(.meter-tile:focus-visible) .meter,
	:global(.meter-tile.selected) .meter {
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

	:global(.meter-tile:hover) .meter::before,
	:global(.meter-tile:focus-visible) .meter::before,
	:global(.meter-tile.selected) .meter::before,
	:global(.meter-tile.metric-preview) .previewed .meter::before {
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
		/* --meter-font-size lets small tiles shrink the values so they don't wrap. */
		font-size: var(--meter-font-size, 1rem);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.best-icon {
		color: var(--dark);
		font-size: 0.8rem;
		font-variation-settings: 'FILL' 1;
		line-height: 1;
	}

	:global(.meter-tile:hover) .metric-value-group,
	:global(.meter-tile:focus-visible) .metric-value-group,
	:global(.meter-tile.selected) .metric-value-group,
	:global(.meter-tile.metric-preview) .previewed .metric-value-group {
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
		font-size: calc(var(--meter-font-size, 1rem) * 1.1);
		line-height: 1;
		font-variation-settings: 'FILL' 1;
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	/* An image icon, colored like the text around it. */
	.image-icon {
		display: block;
		width: calc(var(--meter-font-size, 1rem) * 1.1);
		height: calc(var(--meter-font-size, 1rem) * 1.1);
		background: currentColor;
		mask: var(--icon-url) center / contain no-repeat;
	}

	:global(.meter-tile:hover) .metric-icon,
	:global(.meter-tile:focus-visible) .metric-icon,
	:global(.meter-tile.selected) .metric-icon,
	:global(.meter-tile.metric-preview) .previewed .metric-icon {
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

		.metric-icon {
			opacity: 1;
		}
	}
</style>
