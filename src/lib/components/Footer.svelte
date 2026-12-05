<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children?: Snippet } = $props();
</script>

<footer>
	{@render children?.()}
</footer>

<style>
    footer {
        /* background-color: var(--violet);
        color: var(--light); */
        color: var(--dark);

        width: 100%;
        height: 100%;
        padding: 0.5rem;
        font-size: 1rem;

        display: flex;
        flex-direction: column;
        justify-content: end;
        gap: 1rem;
    }
</style>