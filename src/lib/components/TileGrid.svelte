<script lang="ts" module>
	import type { MetricKey } from '#lib/metrics.ts';

	/** What TileGrid hands to each tile. */
	export interface TileProps {
		selected: boolean;
		/** Metric hovered in another tile, to be previewed in this one. */
		previewMetric: MetricKey | null;
		onSelect: (id: string) => void;
		onHover: (id: string | null) => void;
		onHoverMetric: (metric: MetricKey | null) => void;
	}
</script>

<script lang="ts" generics="T extends { id: string }">
	import type { Snippet } from 'svelte';
	import { flip } from 'svelte/animate';
	import ShowMoreTile, { type PageId } from './ShowMoreTile.svelte';
	import { createSelectionOwner } from '#lib/selection.svelte.ts';

	let {
		items,
		selectedId = $bindable(null),
		hoveredId = $bindable(null),
		activeItem = $bindable(undefined),
		onSelect,
		onHover,
		color,
		tileColor,
		layout = 'grid',
		moreLink,
		tile
	}: {
		items: T[];
		selectedId?: string | null;
		hoveredId?: string | null;
		/** The hovered item, or else the selected one. */
		activeItem?: T | undefined;
		onSelect?: (id: string | null) => void;
		onHover?: (id: string | null) => void;
		color: string;
		tileColor: string;
		/** `grid`: tiles in columns; `list`: one item per row (e.g. a tile with text beside it). */
		layout?: 'grid' | 'list';
		/** Adds a last tile linking to this page ("Mehr anzeigen"). */
		moreLink?: PageId;
		tile: Snippet<[T, TileProps]>;
	} = $props();

	let hoveredMetric = $state<MetricKey | null>(null);

	const selectionOwner = createSelectionOwner('tile-grid');

	function handleSelect(id: string) {
		selectedId = selectedId === id ? null : id;
		if (selectedId) selectionOwner.claim();
		else selectionOwner.release();
		onSelect?.(selectedId);
	}

	// Another diagram selected something: drop our selection.
	$effect(() => {
		if (selectionOwner.isOutbid && selectedId !== null) {
			selectedId = null;
			onSelect?.(null);
		}
	});

	function handleHover(id: string | null) {
		hoveredId = id;
		if (!id) hoveredMetric = null;
		onHover?.(id);
	}

	const handleHoverMetric = (metric: MetricKey | null) => (hoveredMetric = metric);

	/** Tiles glide to their new place when the order changes (instantly with reduced motion). */
	const flipDuration = (distance: number) =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches
			? 0
			: Math.min(600, 250 + Math.sqrt(distance) * 8);

	$effect(() => {
		const activeId = hoveredId ?? selectedId;
		activeItem = items.find((item) => item.id === activeId);
	});
</script>

<section
	class="tile-grid"
	class:list={layout === 'list'}
	style:--grid-color={color}
	style:--tile-color={tileColor}
>
	{#each items as item (item.id)}
		<div class="tile-slot" animate:flip={{ duration: flipDuration }}>
			{@render tile(item, {
				selected: selectedId === item.id,
				previewMetric: hoveredId !== item.id ? hoveredMetric : null,
				onSelect: handleSelect,
				onHover: handleHover,
				onHoverMetric: handleHoverMetric
			})}
		</div>
	{/each}
	{#if moreLink}
		<ShowMoreTile page={moreLink} />
	{/if}
</section>

<style>
	.tile-grid {
		display: grid;
		grid-auto-rows: var(--item-size);
		gap: var(--grid-gap);
		background-color: var(--grid-color);

		--cols: max(1, round(down, (100cqw + var(--grid-gap)) / (var(--item-size) + var(--grid-gap))));
		width: calc(var(--cols) * var(--item-size) + (var(--cols) - 1) * var(--grid-gap));

		grid-template-columns: repeat(var(--cols), var(--item-size));
		/*
		 * Tiles change places when re-sorted: the browser must not pick one as a scroll anchor
		 * and scroll the page after it.
		 */
		overflow-anchor: none;
	}

	/* Holds one tile, so it can be animated when the order changes; the tile fills it. */
	.tile-slot {
		display: grid;
		min-width: 0;
	}

	.tile-grid.list {
		grid-auto-rows: auto;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
	}
</style>
