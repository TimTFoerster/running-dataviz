<script lang="ts" module>
	import type { SortDirection } from '#lib/metrics.ts';

	/** The grid's own order (e.g. by date), offered as the legend's first, neutral entry. */
	export interface DefaultSort<K extends string> {
		key: K;
		label: string;
		/** Material Symbols name. */
		icon: string;
		direction: SortDirection;
	}
</script>

<script lang="ts" generics="K extends string = string">
	import { METRICS, getMetricColors, type MetricKey } from '#lib/metrics.ts';

	let {
		color,
		tileColor,
		metrics = ['pace', 'distance', 'heartRate', 'cadence'],
		icons = {},
		title = 'Farben der Kennzahlen',
		defaultSort,
		sortBy = $bindable(),
		sortDirection = $bindable(),
		selectTitle,
		selected = $bindable(),
		selectAll,
		hovered = $bindable(null),
		colorOverrides = {}
	}: {
		/** The grid's page color and tile color: the metric colors avoid both, as in the grid. */
		color: string;
		tileColor: string;
		metrics?: MetricKey[];
		/** Icons to use instead of the metrics' own, e.g. as a tile shows them. */
		icons?: Partial<Record<MetricKey, string>>;
		/** Read by screen readers only. */
		title?: string;
		/**
		 * Makes the entries sort buttons for the grid next to them, with this order as the
		 * first entry. Bind `sortBy` and `sortDirection` and pass them to the grid.
		 */
		defaultSort?: DefaultSort<K>;
		sortBy?: K;
		sortDirection?: SortDirection;
		/**
		 * Makes the entries buttons choosing one metric (e.g. which one the tiles show), under
		 * this heading. Bind `selected`. Ignored with `defaultSort`.
		 */
		selectTitle?: string;
		selected?: MetricKey | 'all';
		/** Adds a last, neutral option choosing all metrics at once (`selected` = 'all'). */
		selectAll?: { label: string; icon: string };
		/** The option hovered or focused (a metric or 'all'), e.g. to preview the lines. */
		hovered?: MetricKey | 'all' | null;
		/** Colors to use instead of the metrics' own, e.g. a separate one for the song's BPM. */
		colorOverrides?: Partial<Record<MetricKey, string>>;
	} = $props();

	const colors = $derived({ ...getMetricColors([color, tileColor]), ...colorOverrides });

	/** Best first: lowest pace, highest everything else. */
	const bestFirst = (key: MetricKey): SortDirection => (METRICS[key].inverted ? 'asc' : 'desc');

	/** Sort by this key; clicking the active entry again reverses the order. */
	function sortOn(key: K, direction: SortDirection) {
		if (sortBy === key) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortBy = key;
			sortDirection = direction;
		}
	}

	const DIRECTION_TEXT: Record<SortDirection, string> = {
		asc: 'aufsteigend',
		desc: 'absteigend'
	};
	const activeLabel = $derived(
		sortBy === defaultSort?.key
			? defaultSort?.label
			: METRICS[sortBy as unknown as MetricKey]?.label
	);
</script>

{#snippet metricContent(key: MetricKey)}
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
{/snippet}

{#snippet arrow(active: boolean)}
	{#if active}
		<span class="material-symbols-outlined sort-arrow" aria-hidden="true">
			{sortDirection === 'asc' ? 'arrow_upward' : 'arrow_downward'}
		</span>
	{/if}
{/snippet}

{#if defaultSort}
	<div class="metric-legend-sort">
		<p class="sort-title">Sortieren nach</p>
		<ul class="metric-legend" aria-label={`${title}, Sortierung`}>
			<li>
				<button
					type="button"
					class="neutral"
					class:active={sortBy === defaultSort.key}
					aria-pressed={sortBy === defaultSort.key}
					onclick={() => sortOn(defaultSort.key, defaultSort.direction)}
				>
					<span class="material-symbols-outlined" aria-hidden="true">{defaultSort.icon}</span>
					<span>{defaultSort.label}</span>
					{@render arrow(sortBy === defaultSort.key)}
				</button>
			</li>
			{#each metrics as key (key)}
				{@const active = sortBy === (key as string)}
				<li>
					<button
						type="button"
						class:active
						style:--metric-color={colors[key]}
						aria-pressed={active}
						onclick={() => sortOn(key as unknown as K, bestFirst(key))}
					>
						{@render metricContent(key)}
						{@render arrow(active)}
					</button>
				</li>
			{/each}
		</ul>
		<p class="visually-hidden" aria-live="polite">
			Sortiert nach {activeLabel}, {DIRECTION_TEXT[sortDirection ?? 'asc']}
		</p>
	</div>
{:else if selectTitle}
	<div class="metric-legend-sort">
		<p class="sort-title">{selectTitle}</p>
		<ul class="metric-legend" aria-label={selectTitle}>
			{#each metrics as key (key)}
				{@const active = selected === key}
				<li>
					<button
						type="button"
						class:active
						style:--metric-color={colors[key]}
						aria-pressed={active}
						onclick={() => (selected = key)}
						onpointerenter={() => (hovered = key)}
						onpointerleave={() => (hovered = null)}
						onfocus={() => (hovered = key)}
						onblur={() => (hovered = null)}
					>
						{@render metricContent(key)}
					</button>
				</li>
			{/each}
			{#if selectAll}
				<li>
					<button
						type="button"
						class="neutral"
						class:active={selected === 'all'}
						aria-pressed={selected === 'all'}
						onclick={() => (selected = 'all')}
						onpointerenter={() => (hovered = 'all')}
						onpointerleave={() => (hovered = null)}
						onfocus={() => (hovered = 'all')}
						onblur={() => (hovered = null)}
					>
						<span class="material-symbols-outlined" aria-hidden="true">{selectAll.icon}</span>
						<span>{selectAll.label}</span>
					</button>
				</li>
			{/if}
		</ul>
	</div>
{:else}
	<ul class="metric-legend" aria-label={title}>
		{#each metrics as key (key)}
			<li class="static" style:--metric-color={colors[key]}>
				{@render metricContent(key)}
			</li>
		{/each}
	</ul>
{/if}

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

	/* Also keeps the hidden status line inside the legend, so it can't widen a scrolling column. */
	.metric-legend-sort {
		position: relative;
		margin-top: 1rem;
	}

	.metric-legend-sort .metric-legend {
		margin-top: 0.25rem;
	}

	.sort-title {
		font-size: 0.9rem;
	}

	.static,
	button {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.25rem 0.5rem;
		background: var(--metric-color);
		color: var(--dark);
		font-size: 1rem;
	}

	/*
	 * Outlines are drawn inside the buttons (negative offset), so they don't overlap their
	 * neighbours and aren't cut off by a scrolling column around the legend.
	 */
	button {
		--outline: 0px;
		border: 0;
		outline: var(--outline) solid var(--light);
		outline-offset: calc(-1 * var(--outline));
		font: inherit;
		cursor: pointer;
	}

	button.active {
		--outline: 2px;
	}

	button:focus-visible {
		--outline: 2px;
		outline-style: dashed;
	}

	/* The grid's own order: no metric color, light on the page color. */
	button.neutral {
		--outline: 1px;
		background: transparent;
		color: var(--light);
	}

	button.neutral.active,
	button.neutral.active:focus-visible {
		--outline: 3px;
	}

	.material-symbols-outlined {
		font-size: 1.25rem;
	}

	.metric-icon {
		font-variation-settings: 'FILL' 1;
	}

	.sort-arrow {
		margin-left: 0.1rem;
		font-size: 1.1rem;
	}

	/* An image icon, colored like the text. */
	.image-icon {
		width: 1.25rem;
		height: 1.25rem;
		background: currentColor;
		mask: var(--icon-url) center / contain no-repeat;
	}

	.visually-hidden {
		position: absolute;
		top: 0;
		left: 0;
		margin: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
