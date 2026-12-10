<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title = '',
		subtitle = '',
		description = '',
		headingLevel = 3,
		id,
		aside,
		children
	}: {
		/** Heading in the text column; leave empty for a section of text only. */
		title?: string;
		/** Short line under the heading, e.g. how the content is sorted. */
		subtitle?: string;
		/** Explanation under the heading. */
		description?: string;
		headingLevel?: 2 | 3;
		/** Id of the heading, for links and `aria-labelledby`. */
		id?: string;
		/** More content for the text column, e.g. a legend or longer explanations. */
		aside?: Snippet;
		/** The diagram, tiles or other content shown in the wide column. */
		children?: Snippet;
	} = $props();

	const headingId = $derived(
		title ? (id ?? `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`) : undefined
	);
</script>

<!--
	One row of a story page: headings, captions and explanations on the left,
	the diagram or tiles they describe on the right.
-->
<section class="story-section" aria-labelledby={headingId}>
	<div class="story-text">
		{#if title}
			<svelte:element
				this={`h${headingLevel}`}
				id={headingId}
				class="story-title level-{headingLevel}"
			>
				{title}
			</svelte:element>
		{/if}
		{#if subtitle}
			<p class="story-subtitle">{subtitle}</p>
		{/if}
		{#if description}
			<p class="story-description">{description}</p>
		{/if}
		{@render aside?.()}
	</div>
	<div class="story-content">
		{@render children?.()}
	</div>
</section>

<style>
	.story-section {
		display: grid;
		grid-template-columns: var(--story-text-width, 20rem) minmax(0, 1fr);
		column-gap: var(--story-gap, 3rem);
		row-gap: 1rem;
		align-items: start;
	}

	.story-text {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
	}

	.story-title {
		margin: 0;
		font-weight: 400;
		line-height: 1.1;
	}

	.story-title.level-2,
	.story-title.level-3 {
		font-size: 2rem;
	}

	.story-title + .story-description,
	.story-subtitle + .story-description {
		margin-top: 1rem;
	}

	.story-content {
		min-width: 0;
		/* Tile grids size their columns to this width. */
		container-type: inline-size;
	}

	/* Room for only one tile column: text above its content, so diagrams get the full width. */
	@container story (max-width: 40rem) {
		.story-section {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
