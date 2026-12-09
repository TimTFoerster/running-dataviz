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
	.data-list {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		min-width: 0;
		width: 100%;
		background-color: var(--list-color);
        color: var(--light);
        padding: 1rem;
        height: 100vh;
        overflow-y: scroll;

        container-type: inline-size;
	}
</style>
