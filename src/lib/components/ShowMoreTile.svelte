<script lang="ts" module>
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';

	export type PageId = keyof typeof PAGE_COLORS;
</script>

<script lang="ts">
	let {
		page
	}: {
		/** The page to link to: the tile takes its color, and its label from the navigation. */
		page: PageId;
	} = $props();

	const label = $derived(PAGES.find(({ id }) => id === page)?.label ?? page);
</script>

<!-- Last tile of a grid: links to the page with more of the same. -->
<a class="show-more-tile" href="/{page}" style:--more-color={PAGE_COLORS[page].primary}>
	<span>Mehr anzeigen</span>
	<span>{label}</span>
</a>

<style>
	.show-more-tile {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		width: var(--item-size);
		height: var(--item-size);
		padding: 0.75rem;
		background: var(--more-color);
		color: var(--light);
		font-size: 1rem;
		line-height: 1.2;
		text-decoration: none;
		transition: filter 0.15s ease;
	}

	.show-more-tile:hover {
		filter: brightness(1.1);
	}

	.show-more-tile:focus-visible {
		outline: 3px solid var(--light);
		outline-offset: -3px;
	}
</style>
