<script lang="ts">
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import GenreRace from '#lib/components/GenreRace.svelte';
	import SongsGrid from '#lib/components/SongsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import ArtistRunsGrid from '#lib/components/ArtistRunsGrid.svelte';
	import type { ArtistRun } from '#lib/artistRuns.ts';
	import { PAGE_COLORS } from '#lib/constants.js';
	import type { GenreCount, SongItem } from '#lib/songs.ts';
	import type { AudioFeatureKey, SortDirection } from '#lib/metrics.ts';

	const colors = PAGE_COLORS.soundtrack;

	let genre = $state<GenreCount>();
	/** Song hovered in either grid. */
	let activeSong = $state<SongItem>();
	/** Run hovered in the artist runs grid: its songs show in the aside. */
	let artistRun = $state<ArtistRun>();

	/** Order of the grid at the end, chosen in its legend: by plays, or by an audio feature. */
	let sortBy = $state<'playCount' | AudioFeatureKey>('playCount');
	let sortDirection = $state<SortDirection>('desc');
</script>

<ChapterPage
	page="soundtrack"
	lead="Bei fast jedem Lauf lief Musik. Welche Genres und Songs habe ich am meisten gehört, und wie klingen sie?"
>
	<StorySection title="Genre-Rennen" description="Welches Genre habe ich beim Laufen am häufigsten gehört? Fahre nach dem Rennen über ein Genre, um seine Songs zu sehen.">
		<GenreRace top={5} showSubgenres={true} bind:activeGenre={genre} />
	</StorySection>

	<StorySection
		title="Meine meistgehörten Songs"
		subtitle="Sortiert nach Wiedergaben"
		description="Wie Spotify diese Songs einschätzt: Tempo in BPM, dazu Energie, Stimmung (wie positiv ein Song klingt) und Tanzbarkeit, jeweils von 0 bis 100 %."
	>
		{#snippet aside()}
			<MetricLegend
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={['bpm', 'energy', 'valence', 'danceability']}
				title="Farben der Audio-Features"
			/>
		{/snippet}
		<SongsGrid
			variant="features"
			filter="played"
			sortBy="playCount"
			sortDirection="desc"
			limit={6}
			bind:activeSong
			color={colors.primary}
			tileColor={colors.secondary}
		/>
	</StorySection>

	<StorySection
		title="Läufe mit einem Künstler"
		subtitle="Mehr als die Hälfte der Songs von einem Künstler"
		description="Bei manchen Läufen lief fast nur ein Künstler. Die Kachel zeigt sein meistgespieltes Cover in diesem Lauf. Fahre darüber, um die durchschnittlichen Audio-Features aller Songs des Laufs zu sehen, und rechts seine Songs."
	>
		{#snippet aside()}
			<MetricLegend
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={['bpm', 'energy', 'valence', 'danceability']}
				title="Farben der Audio-Features"
			/>
		{/snippet}
		<ArtistRunsGrid bind:activeRun={artistRun} color={colors.primary} tileColor={colors.secondary} />
	</StorySection>

	{#snippet explore()}
		<StorySection
			title="Alle Songs"
			stickyText
			description="Musik, die während meiner Läufe gespielt wurde. Die Werte zeigen den Durchschnitt aller Wiedergaben pro Song."
		>
			{#snippet aside()}
				<MetricLegend
					color={colors.primary}
					tileColor={colors.secondary}
					metrics={['bpm', 'energy', 'valence', 'danceability']}
					title="Farben der Audio-Features"
					defaultSort={{ key: 'playCount', label: 'Wiedergaben', icon: 'play_arrow', direction: 'desc' }}
					bind:sortBy
					bind:sortDirection
				/>
			{/snippet}
		<SongsGrid
			variant="features"
			filter="played"
			{sortBy}
			{sortDirection}
			bind:activeSong
			color={colors.primary}
			tileColor={colors.secondary}
		/>
		</StorySection>
	{/snippet}

	{#snippet aside()}
		{#if artistRun && !activeSong}
			<SongsList run={artistRun.run} highlightColor={colors.secondary} />
		{:else if genre && !activeSong}
			<SongsList {genre} />
		{:else}
			<SongDetails
				{activeSong}
				emptyTitle="Musik beim Laufen"
				emptyMessage="Bewege die Maus über einen Song, um seine Durchschnittswerte zu sehen."
				ariaLabel="Durchschnittswerte des Songs"
			/>
		{/if}
	{/snippet}
</ChapterPage>
