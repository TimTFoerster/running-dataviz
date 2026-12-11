<script lang="ts">
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';
	import type { PageId } from './ShowMoreTile.svelte';

	let {
		page
	}: {
		/** The current page: links to the chapter after it (the start page to the first). */
		page: PageId;
	} = $props();

	const next = $derived(
		page === 'index' ? PAGES[0] : PAGES[PAGES.findIndex(({ id }) => id === page) + 1]
	);
</script>

{#if next}
	<a class="next-chapter" href="/{next.id}" style:--next-color={PAGE_COLORS[next.id].primary}>
		<span>Weiter</span>
		<strong>{next.title} →</strong>
	</a>
{/if}

<style>
	.next-chapter {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1.5rem 2rem;
		background: var(--next-color);
		color: var(--light);
		font-size: 1.5rem;
		text-decoration: none;
		transition: filter 0.15s ease;
	}

	.next-chapter span {
		font-size: 1rem;
	}

	.next-chapter strong {
		font-weight: 400;
	}

	.next-chapter:hover,
	.next-chapter:focus-visible {
		filter: brightness(0.92);
	}
</style>
