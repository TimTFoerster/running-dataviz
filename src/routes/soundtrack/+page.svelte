<script lang="ts">
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import { FEATURE_ICONS } from '#lib/components/SongFeaturesTile.svelte';
	import GenreRace from '#lib/components/GenreRace.svelte';
	import SongsGrid from '#lib/components/SongsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import type { GenreCount, SongItem } from '#lib/songs.ts';

	const colors = PAGE_COLORS.soundtrack;

	let genre = $state<GenreCount>();
	let topSong = $state<SongItem>();
	let gridSong = $state<SongItem>();
	const activeSong = $derived(topSong ?? gridSong);
</script>

<ChapterPage
	page="soundtrack"
	lead="Bei fast jedem Lauf lief Musik. Welche Genres und Songs habe ich am meisten gehört, und wie klingen sie?"
>
	<StorySection title="Genre-Rennen" description="Welches Genre habe ich beim Laufen am häufigsten gehört? Fahre nach dem Rennen über ein Genre, um seine Songs zu sehen.">
		<GenreRace top={5} showSubgenres={true} bind:activeGenre={genre} />
	</StorySection>

	<StorySection
		title="Meine 5 meistgehörten Songs"
		subtitle="Sortiert nach Wiedergaben"
		description="Wie Spotify diese Songs einschätzt: Tempo in BPM, dazu Energie, Stimmung (wie positiv ein Song klingt) und Tanzbarkeit, jeweils von 0 bis 100 %."
	>
		{#snippet aside()}
			<MetricLegend
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={['bpm', 'energy', 'valence', 'danceability']}
				icons={FEATURE_ICONS}
				title="Farben der Audio-Features"
			/>
		{/snippet}
		<SongsGrid
			variant="features"
			filter="played"
			sortBy="playCount"
			sortDirection="desc"
			limit={5}
			bind:activeSong={topSong}
			color={colors.primary}
			tileColor={colors.secondary}
		/>
	</StorySection>

	{#snippet explore()}
		<StorySection
			title="Alle Songs"
			description="Musik, die während meiner Läufe gespielt wurde. Die Werte zeigen den Durchschnitt aller Wiedergaben pro Song."
		>
			<SongsGrid bind:activeSong={gridSong} color={colors.primary} tileColor={colors.secondary} />
		</StorySection>
	{/snippet}

	{#snippet aside()}
		{#if genre && !activeSong}
			<SongsList {genre} />
		{:else}
			<SongDetails
				{activeSong}
				showPace={false}
				emptyTitle="Musik beim Laufen"
				emptyMessage="Bewege die Maus über einen Song, um seine Durchschnittswerte zu sehen."
				ariaLabel="Durchschnittswerte des Songs"
			/>
		{/if}
	{/snippet}
</ChapterPage>
