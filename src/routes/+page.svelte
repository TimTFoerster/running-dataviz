<script lang="ts">
	import { getMetricColors } from '#lib/metrics.ts';
	import Header from '#lib/components/Header.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import RunMap from '#lib/components/RunMap.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import SongTileLegend from '#lib/components/SongTileLegend.svelte';
	import { FEATURE_ICONS } from '#lib/components/SongFeaturesTile.svelte';
	import OppositeDiagram, { SONG_POSITION_LEGEND } from '#lib/components/OppositeDiagram.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
    import SongsGrid from '#lib/components/SongsGrid.svelte';
	import GenreRace from '#lib/components/GenreRace.svelte';
	import FatigueRidgeline from '#lib/components/FatigueRidgeline.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import { COLOR_VARS, PAGE_COLORS } from '#lib/constants.js';
	import {
		featuredRunIds,
		landmarksForRun,
		olympiaparkMap,
		olympiaparkMapView,
		runTracks
	} from '#lib/runTracks.ts';
	import { runCount, totalDistanceKm, type RunItem } from '#lib/runs.ts';
	import { songsByEnergy, songsById, type GenreCount, type SongItem } from '#lib/songs.ts';

	const colors = PAGE_COLORS.index;

	let activeRun = $state<RunItem>();
	/** Example run hovered next to the map; wins over the runs grid further down. */
	let mapRun = $state<RunItem>();
	const shownRun = $derived(mapRun ?? activeRun);
	let diagramHoveredId = $state<string | null>(null);
	let diagramSelectedId = $state<string | null>(null);
	let allSongsHovered = $state(false);
	let allSongsSelected = $state(false);
	let playedSongCount = $state(0);
	let gridSong = $state<SongItem>();
	let paceIncreaseSong = $state<SongItem>();
	let paceDecreaseSong = $state<SongItem>();
	let cadenceSong = $state<SongItem>();
	let featureSong = $state<SongItem>();
	let playsGenre = $state<GenreCount>();
	let paceGenre = $state<GenreCount>();
	let usualPaceGenre = $state<GenreCount>();
	/** Genre hovered in the genre ridgeline. */
	let ridgelineGenre = $state<GenreCount>();
	const activeGenre = $derived(ridgelineGenre ?? usualPaceGenre ?? paceGenre ?? playsGenre);
	const genreSongMetric = $derived(
		ridgelineGenre ? 'plays' : usualPaceGenre ? 'paceVsUsual' : paceGenre ? 'pace' : 'plays'
	);
	// Side panel, first match wins: a hovered dot, the hovered diagram (all songs), a genre,
	// the selected diagram (all songs), a selected song. Only one item is selected at a time.
	const songById = (id: string | null) => (id ? songsById.get(id) : undefined);
	const showAllSongs = $derived(allSongsHovered || (allSongsSelected && !activeGenre));
	const activeSong = $derived(
		songById(diagramHoveredId) ??
			(showAllSongs || activeGenre ? undefined : (songById(diagramSelectedId) ?? gridSong ?? paceIncreaseSong ?? paceDecreaseSong ?? cadenceSong ?? featureSong))
	);
</script>

<header>
	<Header />
</header>

<main class="story" style:--page-primary={colors.primary} style:--page-secondary={colors.secondary}>
    <h1>Meine kleine Olympiade</h1>

    <StorySection description="In der ersten Jahreshälfte 2026 habe ich für einen Halbmarathon im Olympiapark trainiert. Dabei habe ich fast immer Musik gehört. Jetzt möchte ich wissen, wie sich das auf meine Läufe ausgewirkt hat.">
        <div class="stats" aria-label="Zusammenfassung">
            <div><strong>{Math.round(totalDistanceKm)}</strong><span>km gelaufen</span></div>
            <div><strong>{runCount}</strong><span>Trainingsläufe</span></div>
            <div><strong>{playedSongCount}</strong><span>Songs gehört</span></div>
        </div>
    </StorySection>

    <StorySection description="Der Großteil meines Trainings fand im Olympiapark statt, wo ich immer wieder ähnliche Strecken gelaufen bin.">
        {#snippet aside()}
            <div class="map-runs">
                <RunsGrid
                    ids={featuredRunIds}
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
            activeRunId={shownRun?.id}
            trackColor="var(--yellow)"
            trackOpacity={0.5}
            trackBlend="normal"
            trackStrokeWidth={4}
            ariaLabel="Karte des Olympiaparks mit allen Trainingsläufen. Häufig gelaufene Strecken sind kräftiger."
        />
    </StorySection>

    <!-- <StorySection title="Auswertung" headingLevel={2}>
        <p class="hint">Bewege deine Maus bei den Auswertungen auf die Inhalte, um Details anzuzeigen</p>
    </StorySection> -->

    <StorySection
        title="Meine schnellsten Läufe"
        subtitle="Sortiert nach Pace"
        description="Pace: Geschwindigkeit eines Läufers in Minuten pro Kilometer. Je niedriger die Zahl, desto schneller"
    >
        {#snippet aside()}
            <MetricLegend color={colors.primary} tileColor={colors.secondary} />
        {/snippet}
        <RunsGrid
            bind:activeRun
            color={colors.primary}
            tileColor={colors.secondary}
            sortBy="pace"
            limit={5}
            moreLink="olympiapark"
        />
    </StorySection>

    <StorySection title="Meine 5 schnellsten Songs" subtitle="Sortiert nach Pace">
        {#snippet aside()}
            <SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={["pace"]} />
        {/snippet}
        <SongsGrid
            filter="played"
            sortBy="pace"
            limit={5}
            bind:activeSong={gridSong}
            color={colors.primary}
            tileColor={colors.secondary}
            metrics={["pace"]}
            moreLink="musik"
        />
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
                metrics={["bpm", "energy", "valence", "danceability"]}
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
            bind:activeSong={featureSong}
            color={colors.primary}
            tileColor={colors.secondary}
            moreLink="musik"
        />
    </StorySection>

    <StorySection title="Genre-Rennen" description="Welches Genre habe ich beim Laufen am häufigsten gehört?">
        <GenreRace top={5} showSubgenres={true} bind:activeGenre={playsGenre} />
    </StorySection>

    <StorySection
        title="Songs, die mich am meisten beschleunigt haben"
        description="Meine Pace während eines Songs, verglichen mit meiner üblichen Pace an denselben Stellen. Ohne den ersten und letzten Song eines Laufs und ohne selten gelaufene Strecken."
    >
        {#snippet aside()}
            <SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={["pace"]} />
        {/snippet}
        <SongsGrid
            filter="paceIncrease"
            sortBy="paceVsUsual"
            limit={5}
            bind:activeSong={paceIncreaseSong}
            color={colors.primary}
            tileColor={colors.secondary}
            metrics={["pace"]}
            moreLink="insights"
        />
    </StorySection>

    <StorySection
        title="Songs, die mich am meisten gebremst haben"
        description="Meine Pace während eines Songs, verglichen mit meiner üblichen Pace an denselben Stellen. Ohne den ersten und letzten Song eines Laufs und ohne selten gelaufene Strecken."
    >
        {#snippet aside()}
            <SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={["pace"]} />
        {/snippet}
        <SongsGrid
            filter="paceDecrease"
            sortBy="paceVsUsual"
            sortDirection="desc"
            limit={5}
            bind:activeSong={paceDecreaseSong}
            color={colors.primary}
            tileColor={colors.secondary}
            metrics={["pace"]}
            moreLink="insights"
        />
    </StorySection>

    <StorySection
        title="Song-Energie vs. Pace"
        subtitle="{playedSongCount} Songs"
        description="Spotify bewertet Songs nach 'Energie'. Jeder Punkt steht für einen im Training gehörten Song."
    >
        {#snippet aside()}
            <Legend title="Gehört als:" legendItems={SONG_POSITION_LEGEND} layout="column" />
        {/snippet}
        <OppositeDiagram
            id="song-energy"
            showHeader={false}
            bind:songCount={playedSongCount}
            bind:hoveredId={diagramHoveredId}
            bind:selectedId={diagramSelectedId}
            bind:allSongsHovered
            bind:allSongsSelected
        />
    </StorySection>

    <StorySection title="Genre-Rennen nach Pace" description="Bei welchem Genre bin ich im Schnitt am schnellsten gelaufen?">
        <GenreRace color={COLOR_VARS.green} metric="pace" top={5} showSubgenres={false} bind:activeGenre={paceGenre} />
    </StorySection>

    <StorySection
        title="Songs, die zu meiner Kadenz passen (change me)"
        description="Wie nah meine Schrittfrequenz (durchgezogen) am Takt des Songs (gestrichelt) lag, über den ganzen Song gemittelt. Halbes und doppeltes Tempo zählen auch: 170 Schritte zu 85 BPM sind ebenfalls im Takt."
    >
        {#snippet aside()}
            <SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={["cadence", "bpm"]} />
        {/snippet}
        <SongsGrid
            filter="cadenceVsBpm"
            sortBy="cadenceVsBpm"
            limit={5}
            bind:activeSong={cadenceSong}
            color={colors.primary}
            tileColor={colors.secondary}
            metrics={["cadence", "bpm"]}
            moreLink="insights"
        />
    </StorySection>

    <StorySection
        title="Ermüdung im Lauf"
        subtitle="Puls, Kadenz und Pace je Zehntel der Strecke"
        description="Wie verteilen sich Puls, Schrittfrequenz und Pace am Anfang eines Laufs im Vergleich zum Ende? Steigt der Puls bei gleichem Tempo, ist das Herz-Drift; sinken Kadenz oder Pace, lassen die Beine nach. Das erste Zehntel enthält das Aufwärmen."
    >
        <FatigueRidgeline metricColors={getMetricColors([colors.primary, colors.secondary])} />
    </StorySection>

    <StorySection
        title="Puls, Kadenz und Pace je Genre"
        subtitle="Verteilung während der Songs eines Genres"
        description="Wie verteilen sich meine Werte, je nachdem welches Genre gerade lief? Die gestrichelte Linie zeigt den Median aller Messpunkte. Fahre über ein Genre, um seine Songs zu sehen."
    >
        <FatigueRidgeline
            groupBy="genre"
            metricColors={getMetricColors([colors.primary, colors.secondary])}
            bind:hoveredGenre={ridgelineGenre}
        />
    </StorySection>
</main>

{#if activeSong}
	<SongDetails
		{activeSong}
		ariaLabel="Details des Songs"
	/>
{:else}
	<SongsList
		paceColor={getMetricColors([colors.primary, colors.secondary]).pace}
		run={shownRun}
		genre={activeGenre}
		songs={showAllSongs ? songsByEnergy : null}
		title="Alle Songs"
		subtitle="Nach Energie sortiert"
		songMetric={showAllSongs ? 'energy' : genreSongMetric}
	/>
{/if}

<style>
	/* Text column on the left, diagrams and tiles on the right (see StorySection). */
	.story {
		container: story / inline-size;
		display: flex;
		flex-direction: column;
		gap: 4rem;
		/* Same width and edges as data header plus tile list on the other pages. */
		flex: none;
		width: var(--content-width);
		height: 100vh;
		overflow-y: scroll;
		padding: 1rem var(--list-padding) 4rem 2rem;
		/* Text column as wide as the data header's text, content where the tile list starts. */
		--story-text-width: calc(var(--data-header-width) - 4rem);
		--story-gap: calc(2rem + var(--list-padding));
		background-color: var(--page-primary);
		color: var(--light);
	}

	.story h1 {
		line-height: 1.1;
	}

	.stats {
		display: flex;
		justify-content: space-between;
		gap: 1.5rem;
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

	.hint {
		font-size: 1rem;
	}
</style>
