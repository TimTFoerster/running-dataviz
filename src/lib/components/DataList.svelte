<script lang="ts">
	import type { Snippet } from 'svelte';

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
		gap: 4rem;
		min-width: 0;
		width: 100%;
		background-color: var(--list-color);
        color: var(--light);
        padding: 1rem;
	}
</style>
