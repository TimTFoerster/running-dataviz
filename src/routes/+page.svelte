<script lang="ts">
	import fatigue from 'virtual:run-fatigue';
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import ChapterCards from '#lib/components/ChapterCards.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import RunMap from '#lib/components/RunMap.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { formatPace, getMetricColors } from '#lib/metrics.ts';
	import {
		featuredRunIds,
		landmarksForRun,
		olympiaparkMap,
		olympiaparkMapView,
		runTracks
	} from '#lib/runTracks.ts';
	import { HALF_MARATHON_TIME, runCount, totalDistanceKm, type RunItem } from '#lib/runs.ts';
	import { allSongs, getGenreRanking } from '#lib/songs.ts';

	const colors = PAGE_COLORS.index;

	/** Example run hovered next to the map. */
	let mapRun = $state<RunItem>();

	const playedSongCount = allSongs.filter((song) => song.playCount > 0).length;

	// One finding per chapter, from the data, as a teaser on its card.
	const heartRate = fatigue.metrics.heartRate.deciles;
	const genresByPlays = getGenreRanking(5);
	const topGenre = genresByPlays[0];
	const topGenreShare = Math.round(
		(topGenre.count / genresByPlays.reduce((total, genre) => total + genre.count, 0)) * 100
	);
	const fastestGenre = getGenreRanking(5, { sortBy: 'pace' }).find(
		(genre) => genre.label !== 'Other' && genre.pace !== null
	);

	const teasers = {
		training: `Wie ich besser wurde, und was in jedem Lauf passiert: Mein Puls steigt vom ersten bis zum letzten Zehntel im Schnitt von ${Math.round(heartRate[0].median ?? 0)} auf ${Math.round(heartRate.at(-1)?.median ?? 0)} bpm.`,
		soundtrack: `Was ich beim Laufen höre: ${topGenre.label} lief am häufigsten, bei ${topGenreShare} % aller Songs.`,
		wirkung: fastestGenre
			? `Ob Musik mich antreibt: Am schnellsten lief ich zu ${fastestGenre.label}, im Schnitt ${formatPace(fastestGenre.pace)} min/km.`
			: 'Ob Musik mich antreibt, und welche Songs mich bremsen.',
		halbmarathon: `Das Finale: 21,1 km im Englischen Garten in ${HALF_MARATHON_TIME}`
	};
</script>

<ChapterPage
	page="index"
	title="Meine kleine Olympiade"
	lead="In der ersten Jahreshälfte 2026 habe ich für einen Halbmarathon im Olympiapark trainiert. Dabei habe ich fast immer Musik gehört. Jetzt möchte ich wissen, wie sich das auf meine Läufe ausgewirkt hat."
>
	{#snippet intro()}
		<div class="stats" aria-label="Zusammenfassung">
			<div><strong>{Math.round(totalDistanceKm)}</strong><span>km gelaufen</span></div>
			<div><strong>{runCount}</strong><span>Trainingsläufe</span></div>
			<div><strong>{playedSongCount}</strong><span>Songs gehört</span></div>
		</div>
	{/snippet}

	<StorySection description="Der Großteil meines Trainings fand im Olympiapark statt, wo ich immer wieder ähnliche Strecken gelaufen bin.">
		{#snippet aside()}
			<div class="map-runs">
				<RunsGrid
					ids={featuredRunIds}
					sortBy="date"
					layout="list"
					bind:activeRun={mapRun}
					color={colors.primary}
					tileColor={colors.secondary}
				/>
			</div>
		{/snippet}
		<RunMap
			tracks={runTracks}
			map={olympiaparkMap}
			view={olympiaparkMapView}
			annotations={landmarksForRun(mapRun?.id)}
			activeRunId={mapRun?.id}
			trackColor="var(--yellow)"
			trackOpacity={0.5}
			trackBlend="normal"
			trackStrokeWidth={4}
			ariaLabel="Karte des Olympiaparks mit allen Trainingsläufen. Häufig gelaufene Strecken sind kräftiger."
		/>
	</StorySection>

	<StorySection
		title="Vier Kapitel"
		headingLevel={2}
		description="Vom Training über die Musik bis zur Frage, ob sie mich schneller macht, und zum Halbmarathon als Finale."
	>
		<ChapterCards {teasers} />
	</StorySection>

	{#snippet aside()}
		<SongsList
			run={mapRun}
			paceColor={getMetricColors([colors.primary, colors.secondary]).pace}
			highlightColor={colors.secondary}
		/>
	{/snippet}
</ChapterPage>

<style>
	.stats {
		display: flex;
		gap: 3rem;
	}

	.stats div {
		display: flex;
		flex-direction: column;
		min-width: 4.5rem;
	}

	.stats strong {
		font-size: 3rem;
		font-weight: 400;
		line-height: 1;
	}

	.stats span {
		margin-top: 0.35rem;
		font-size: 0.9rem;
	}

	.map-runs {
		margin-top: 1.5rem;
	}
</style>
