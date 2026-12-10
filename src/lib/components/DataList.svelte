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
	/* As many tile columns as fit, and exactly that wide (see --list-width in app.css). */
	.data-list {

		display: flex;
		flex-direction: column;
		gap: 3rem;
		flex: none;
		width: var(--list-width);
		background-color: var(--list-color);
        color: var(--light);
        padding: var(--list-padding);
        height: 100vh;
        overflow-y: scroll;

        container-type: inline-size;
	}
</style>
