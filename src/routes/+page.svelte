<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import DiagramHeader from '#lib/components/DiagramHeader.svelte';
	import OppositeDiagram from '#lib/components/OppositeDiagram.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
    import SongsGrid from '#lib/components/SongsGrid.svelte';
	import GenreRace from '#lib/components/GenreRace.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import { COLOR_VARS, PAGE_COLORS } from '#lib/constants.js';
	import { olympiaparkMap, runTracks } from '#lib/runTracks.ts';
	import { runCount, totalDistanceKm, type RunItem } from '#lib/runs.ts';
	import { songsByEnergy, songsById, type GenreCount, type SongItem } from '#lib/songs.ts';

	const subtitles = [
		'In der ersten Jahreshälfte 2026 habe ich für den Münchner Halbmarathon trainiert. Das Training fand zum Großteil im Olympiapark statt',
		'Wie hat das Hören von Musik meine Läufe beeinflusst?'
	];
	const colors = PAGE_COLORS.index;

	let activeRun = $state<RunItem>();
	let diagramHoveredId = $state<string | null>(null);
	let diagramSelectedId = $state<string | null>(null);
	let allSongsHovered = $state(false);
	let allSongsSelected = $state(false);
	let playedSongCount = $state(0);
	let gridSong = $state<SongItem>();
	let paceIncreaseSong = $state<SongItem>();
	let paceDecreaseSong = $state<SongItem>();
	let cadenceSong = $state<SongItem>();
	let playsGenre = $state<GenreCount>();
	let paceGenre = $state<GenreCount>();
	let usualPaceGenre = $state<GenreCount>();
	const activeGenre = $derived(usualPaceGenre ?? paceGenre ?? playsGenre);
	const genreSongMetric = $derived(usualPaceGenre ? 'paceVsUsual' : paceGenre ? 'pace' : 'plays');
	// Side panel, first match wins: a hovered dot, the hovered diagram (all songs), a genre,
	// the selected diagram (all songs), a selected song. Only one item is selected at a time.
	const songById = (id: string | null) => (id ? songsById.get(id) : undefined);
	const showAllSongs = $derived(allSongsHovered || (allSongsSelected && !activeGenre));
	const activeSong = $derived(
		songById(diagramHoveredId) ??
			(showAllSongs || activeGenre ? undefined : (songById(diagramSelectedId) ?? gridSong ?? paceIncreaseSong ?? paceDecreaseSong ?? cadenceSong))
	);
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary} style:--page-secondary={colors.secondary}>
    <DataHeader
        title="Meine kleine Olympiade"
        {subtitles}
        color={colors.primary}
        tracks={runTracks}
        map={olympiaparkMap}
        hasImage={true}
    />

    <DataList color={colors.primary}>
        <div class="stats" aria-label="Zusammenfassung">
            <div><strong>{Math.round(totalDistanceKm)}</strong><span>km gelaufen</span></div>
            <div>
                <strong>{runCount}</strong><span>Trainingsläufe</span>
            </div>
            <div><strong>{playedSongCount}</strong><span>Songs gehört</span></div>
        </div>
        <div class="diagram-container">
            <OppositeDiagram
                id="song-energy"
                bind:songCount={playedSongCount}
                bind:hoveredId={diagramHoveredId}
                bind:selectedId={diagramSelectedId}
                bind:allSongsHovered
                bind:allSongsSelected
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Meine 5 schnellsten Läufe"
                description="Sortiert nach Pace"
            />
            <RunsGrid
                bind:activeRun
                color={colors.primary}
                tileColor={colors.secondary}
                sortBy="pace"
                limit={5}
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Meine 5 schnellsten Songs"
                description="Sortiert nach Pace"
            />
            <SongsGrid
                filter="played"
                sortBy="pace"
                limit={5}
                bind:activeSong={gridSong}
                color={colors.primary}
                tileColor={colors.secondary}
                metrics={["pace"]}
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Songs, die mich am meisten beschleunigt haben"
                description="Meine Pace während eines Songs, verglichen mit meiner üblichen Pace an denselben Stellen. Ohne den ersten und letzten Song eines Laufs und ohne selten gelaufene Strecken."
            />
            <SongsGrid
                filter="paceIncrease"
                sortBy="paceVsUsual"
                limit={5}
                bind:activeSong={paceIncreaseSong}
                color={colors.primary}
                tileColor={colors.secondary}
                metrics={["pace"]}
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Songs, die mich am meisten gebremst haben"
                description="Meine Pace während eines Songs, verglichen mit meiner üblichen Pace an denselben Stellen. Ohne den ersten und letzten Song eines Laufs und ohne selten gelaufene Strecken."
            />
            <SongsGrid
                filter="paceDecrease"
                sortBy="paceVsUsual"
                sortDirection="desc"
                limit={5}
                bind:activeSong={paceDecreaseSong}
                color={colors.primary}
                tileColor={colors.secondary}
                metrics={["pace"]}
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Songs, die zu meiner Kadenz passen (change me)"
                description="Wie nah meine Schrittfrequenz (durchgezogen) am Takt des Songs (gestrichelt) lag, über den ganzen Song gemittelt. Halbes und doppeltes Tempo zählen auch: 170 Schritte zu 85 BPM sind ebenfalls im Takt."
            />
            <SongsGrid
                filter="cadenceVsBpm"
                sortBy="cadenceVsBpm"
                limit={5}
                bind:activeSong={cadenceSong}
                color={colors.primary}
                tileColor={colors.secondary}
                metrics={["cadence", "bpm"]}
            />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Genre-Rennen"
                description="Welches Genre habe ich beim Laufen am häufigsten gehört?"
            />
            <GenreRace top={5} showSubgenres={true} bind:activeGenre={playsGenre} />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Genre-Rennen nach Pace"
                description="Bei welchem Genre bin ich im Schnitt am schnellsten gelaufen?"
            />
            <GenreRace color={COLOR_VARS.green} metric="pace" top={5} showSubgenres={false} bind:activeGenre={paceGenre} />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Genre-Rennen gegen meine übliche Pace"
                description="Bei welchem Genre bin ich schneller gelaufen als sonst an denselben Stellen? Ohne den ersten und letzten Song eines Laufs und ohne selten gelaufene Strecken."
            />
            <GenreRace color={COLOR_VARS.darkGreen} metric="paceVsUsual" top={5} showSubgenres={false} bind:activeGenre={usualPaceGenre} />
        </div>
    </DataList>
</main>

{#if activeSong}
	<SongDetails
		{activeSong}
		ariaLabel="Details des Songs"
		width="35rem"
	/>
{:else}
	<SongsList
		run={activeRun}
		genre={activeGenre}
		songs={showAllSongs ? songsByEnergy : null}
		title="Alle Songs"
		subtitle="Nach Energie sortiert"
		songMetric={showAllSongs ? 'energy' : genreSongMetric}
	/>
{/if}

<style>

	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}

	.stats {
		display: flex;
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

    .diagram-container {
        display: flex;
        flex-direction: column;
        gap:1rem;
    }
</style>
