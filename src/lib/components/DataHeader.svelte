<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		subtitles: string[];
		color: string;
		/** Visual below the title, e.g. a RunMap; it fills the header's width. */
		children?: Snippet;
		/** Shown at the bottom of the header, e.g. a MetricLegend for the tiles next to it. */
		legend?: Snippet;
	}

	let {
		title,
		subtitles,
		color,
		children,
		legend
	}: Props = $props();
</script>

<div
	class="container"
	style:--bg-color={color}
>
	<div class="title-subtitle">
		<h1 class="title">{title}</h1>
        {#each subtitles as subtitle}
			<span>{subtitle}</span>
        {/each}
	</div>
    {#if children}
        <div class="map">{@render children()}</div>
    {/if}
    {#if legend}
        <div class="legend">{@render legend()}</div>
    {/if}
</div>

<style>
	.container {
		background-color: var(--bg-color);
		color: var(--light);
		padding: 1rem 2rem 1rem 2rem;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
        align-items: end;
        flex: none;
        width: var(--data-header-width);
        text-align: right;
	}

	.title-subtitle {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
        gap: 1rem;
	}

	/* Right-aligned like the rest of the header. */
	.legend :global(.metric-legend) {
		align-items: flex-end;
	}

	/* The map fills the header's width, keeping room on the left for its labels. */
	.map {
		--annotation-gutter: 5rem;
		box-sizing: border-box;
		width: 100%;
		height: auto;
		padding-left: var(--annotation-gutter);
	}

	.map :global(.run-map) {
		width: 100%;
		height: auto;
	}
</style>
