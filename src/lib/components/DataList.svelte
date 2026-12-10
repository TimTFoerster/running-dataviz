<script lang="ts">
	import type { Snippet } from 'svelte';
    import { PAGE_COLORS } from '#lib/constants.js';

	let {
		children,
		color = 'var(--violet)',
		label = 'Diagramme'
	}: { children: Snippet; color?: string; label?: string } = $props();
</script>

<section class="data-list" aria-label={label} style:--list-color={color}>
	{@render children()}
</section>

<style>
	/*
	 * As many tile columns as fit between the data header and the side panel (at its minimum
	 * width), and exactly that wide: the side panel gets the rest.
	 */
	.data-list {
		--list-space: calc(
			100vw - var(--navitem-size) - var(--data-header-width) - var(--aside-min-width) -
				var(--list-padding) * 2 - var(--scrollbar-width)
		);
		--list-cols: max(
			1,
			round(down, (var(--list-space) + var(--grid-gap)) / (var(--item-size) + var(--grid-gap)))
		);

		display: flex;
		flex-direction: column;
		gap: 3rem;
		flex: none;
		/* Tiles plus padding and the scrollbar, which both sit inside this width. */
		width: calc(
			var(--list-cols) * var(--item-size) + (var(--list-cols) - 1) * var(--grid-gap) +
				var(--list-padding) * 2 + var(--scrollbar-width)
		);
		background-color: var(--list-color);
        color: var(--light);
        padding: var(--list-padding);
        height: 100vh;
        overflow-y: scroll;

        container-type: inline-size;
	}
</style>
