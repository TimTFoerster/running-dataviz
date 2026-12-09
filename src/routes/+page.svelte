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
	import { runTracks } from '#lib/runTracks.ts';
	import { runCount, totalDistanceKm, type RunItem } from '#lib/runs.ts';
	import { songsById, type GenreCount, type SongItem } from '#lib/songs.ts';

	const subtitles = [
		'In der ersten Jahreshälfte 2026 habe ich für den Münchner Halbmarathon trainiert. Das Training fand zum Großteil im Olympiapark statt',
		'Wie hat das Hören von Musik meine Läufe beeinflusst?'
	];
	const colors = PAGE_COLORS.index;

	let activeRun = $state<RunItem>();
	let hoveredSongId = $state<string | null>(null);
	let playedSongCount = $state(0);
	let gridSong = $state<SongItem>();
	let playsGenre = $state<GenreCount>();
	let paceGenre = $state<GenreCount>();
	const activeGenre = $derived(paceGenre ?? playsGenre);
	// A song hovered in the diagram wins over a genre, which wins over a song from the grid.
	const diagramSong = $derived(hoveredSongId ? songsById.get(hoveredSongId) : undefined);
	const activeSong = $derived(diagramSong ?? (activeGenre ? undefined : gridSong));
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
                onHoverSong={(songId) => (hoveredSongId = songId)}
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
    </DataList>
</main>

{#if activeSong}
	<SongDetails
		{activeSong}
		ariaLabel="Details des Songs"
		width="35rem"
	/>
{:else}
	<SongsList run={activeRun} genre={activeGenre} songMetric={paceGenre ? 'pace' : 'plays'} />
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
