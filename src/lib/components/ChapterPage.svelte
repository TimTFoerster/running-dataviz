<script lang="ts">
	import type { Snippet } from 'svelte';
	import Header from './Header.svelte';
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';
	import type { PageId } from './ShowMoreTile.svelte';

	let {
		page,
		title,
		lead = '',
		intro,
		children,
		explore,
		exploreTitle = 'Jetzt selbst entdecken',
		aside
	}: {
		/** The page: sets its colors and the link to the next chapter. */
		page: PageId;
		/** Main heading; defaults to the chapter title from PAGES. */
		title?: string;
		/** The chapter's question or premise, under the heading. */
		lead?: string;
		/** Content under the lead, e.g. key numbers. */
		intro?: Snippet;
		/** The author-driven part: story sections, in reading order. */
		children?: Snippet;
		/** The reader-driven part after the story: the full grid to explore. */
		explore?: Snippet;
		exploreTitle?: string;
		/** Side panel right of the page, e.g. a song list. */
		aside?: Snippet;
	} = $props();

	const colors = $derived(PAGE_COLORS[page]);
	const chapterIndex = $derived(PAGES.findIndex(({ id }) => id === page));
	const chapter = $derived(PAGES[chapterIndex]);
	/** The start page leads into the first chapter, each chapter into the next. */
	const next = $derived(page === 'index' ? PAGES[0] : PAGES[chapterIndex + 1]);
	const heading = $derived(title ?? chapter?.title ?? '');
</script>

<svelte:head>
	<title>{chapter ? `${chapter.title} – ` : ''}Meine kleine Olympiade</title>
</svelte:head>

<header>
	<Header />
</header>

<!--
	A chapter as a martini glass: a guided story first, then the full data to explore,
	then the way to the next chapter.
-->
<main
	class="chapter"
	style:--page-primary={colors.primary}
	style:--page-secondary={colors.secondary}
>
	<div class="chapter-intro">
		<h1>{heading}</h1>
		{#if lead}
			<p class="lead">{lead}</p>
		{/if}
		{@render intro?.()}
	</div>

	{@render children?.()}

	{#if explore}
		<div class="explore-divider">
			<h2>{exploreTitle}</h2>
		</div>
		{@render explore()}
	{/if}

	{#if next}
		<a class="next-chapter" href="/{next.id}" style:--next-color={PAGE_COLORS[next.id].primary}>
			<span>Weiter</span>
			<strong>{next.title} →</strong>
		</a>
	{/if}
</main>

{@render aside?.()}

<style>
	/* Text column on the left, diagrams and tiles on the right (see StorySection). */
	.chapter {
		container: story / inline-size;
		display: flex;
		flex-direction: column;
		gap: 4rem;
		/* Same width and edges as data header plus tile list. */
		flex: none;
		width: var(--content-width);
		height: 100vh;
		overflow-y: scroll;
		padding: 1rem var(--list-padding) 4rem 2rem;
		/* Text column as wide as a data header's text, content where a tile list starts. */
		--story-text-width: calc(var(--data-header-width) - 4rem);
		--story-gap: calc(2rem + var(--list-padding));
		background-color: var(--page-primary);
		color: var(--light);
	}

	.chapter-intro {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		max-width: 48rem;
	}

	.chapter-intro h1 {
		line-height: 1.1;
	}

	.lead {
		font-size: 1.25rem;
		line-height: 1.4;
	}

	/* Where the story ends and exploring begins. */
	.explore-divider {
		padding-top: 2rem;
		border-top: 3px solid var(--light);
	}

	.explore-divider h2 {
		margin: 0;
		font-size: 2.5rem;
		line-height: 1.1;
	}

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
