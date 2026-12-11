<script lang="ts">
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';
	import type { PageId } from './ShowMoreTile.svelte';

	let {
		teasers
	}: {
		/** One finding per chapter, shown on its card; chapters without one get no card. */
		teasers: Partial<Record<PageId, string>>;
	} = $props();

	const chapters = $derived(
		PAGES.flatMap((page, index) =>
			teasers[page.id as PageId] ? [{ ...page, number: index + 1, teaser: teasers[page.id as PageId]! }] : []
		)
	);
</script>

<!-- The chapters as a table of contents, each with one finding as a teaser. -->
<nav class="chapter-cards" aria-label="Kapitel">
	{#each chapters as chapter (chapter.id)}
		<a
			class="chapter-card"
			href="/{chapter.id}"
			style:--card-color={PAGE_COLORS[chapter.id as PageId].primary}
		>
			<span class="number">Kapitel {chapter.number}</span>
			<strong class="title">{chapter.title}</strong>
			<span class="teaser">{chapter.teaser}</span>
			<span class="more" aria-hidden="true">Lesen →</span>
		</a>
	{/each}
</nav>

<style>
	.chapter-cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--grid-gap);
	}

	.chapter-card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-height: var(--item-size);
		padding: 1rem;
		background: var(--card-color);
		color: var(--light);
		text-decoration: none;
		transition: filter 0.15s ease;
	}

	.chapter-card:hover,
	.chapter-card:focus-visible {
		filter: brightness(0.92);
	}

	.number,
	.more {
		font-size: 0.85rem;
	}

	.title {
		font-size: 1.5rem;
		font-weight: 400;
		line-height: 1.1;
	}

	.teaser {
		flex: 1;
		font-size: 1rem;
		line-height: 1.35;
	}
</style>
