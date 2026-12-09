<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import OppositeDiagram from '#lib/components/OppositeDiagram.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
    import { PAGE_COLORS } from '#lib/constants.js';
    import DataHeader from '#lib/components/DataHeader.svelte';
	import { runTracks } from '#lib/runTracks.ts';
    import DiagramHeader from '#lib/components/DiagramHeader.svelte';

    const subtitles = [
        'In der ersten Jahreshälfte 2026 habe ich für den Münchner Halbmarathon trainiert. Das Training fand zum Großteil im Olympiapark statt',
        'Wie hat das Hören von Musik meine Läufe beeinflusst?'
	];
	const colors = PAGE_COLORS.index;

	interface RunSummary {
		summary: { distance_km: number };
	}

	const totalDistanceKm = (runsAnalysis as RunSummary[]).reduce(
		(total, run) => total + run.summary.distance_km,
		0
	);
	let selectedRunId = $state<string | null>(null);
	let hoveredRunId = $state<string | null>(null);
	let playedSongCount = $state(0);

	const analysisByRunId = new Map(runsAnalysis.map((run) => [run.run_id, run] as const));
	const artworks = new Map(
		runsAnalysis.flatMap((run) =>
			run.songs_played.map((song) => [song.track_id, song.cover_url] as const)
		)
	);
	const activeRunId = $derived(hoveredRunId ?? selectedRunId);
	const activeRun = $derived(activeRunId ? analysisByRunId.get(activeRunId) : undefined);

	function toggleSelectedRun(runId: string) {
		selectedRunId = selectedRunId === runId ? null : runId;
	}

	function setHoveredRun(runId: string | null) {
		hoveredRunId = runId;
	}
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary} style:--page-secondary={colors.secondary}>
    <!-- <section class="overview" aria-labelledby="page-title">
        <div class="overview-copy">
            <p class="eyebrow">im Olympiapark München</p>
            <h1 id="page-title">Meine kleine Olympiade</h1>
            <p class="intro">
                In der ersten Jahreshälfte 2026 habe ich für den Halbmarathon im Englischen Garten
                trainiert. Wie hat das Hören von Musik meine Läufe beeinflusst?
            </p>
        </div>
    </section> -->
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
                <strong>{runsAnalysis.length}</strong><span>Trainingsläufe</span>
            </div>
            <div><strong>{playedSongCount}</strong><span>Songs gehört</span></div>
        </div>
        <div class="diagram-container">
            <OppositeDiagram id="song-energy" bind:songCount={playedSongCount} />
        </div>
        <div class="diagram-container">
            <DiagramHeader
                title="Meine 5 schnellsten Läufe"
                description="Sortiert nach Pace"
            />
            <DataGrid
                {selectedRunId}
                onSelectRun={toggleSelectedRun}
                onHoverRun={setHoveredRun}
                color={colors.primary}
                tileColor={colors.secondary}
                sortBy="avg_pace_min_km"
                sortDirection="asc"
                limit={5}
            />
        </div>
    </DataList>
</main>

<SongsList
	songs={activeRun?.songs_played ?? null}
	runStartTime={activeRun?.start_time ?? null}
	{artworks}
/>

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
