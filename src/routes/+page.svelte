<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import OppositeDiagram from '#lib/components/OppositeDiagram.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
    import { PAGE_COLORS } from '#lib/constants.js';
    import DataHeader from '#lib/components/DataHeader.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import { runTracks } from '#lib/runTracks.ts';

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
	let playedSongCount = $state(0);
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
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

    <DataList>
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
        <div>
            <DataGrid
                {selectedRunId}
                onSelectRun={toggleSelectedRun}
                onHoverRun={setHoveredRun}
                color={colors.primary}
                tileColor={colors.secondary}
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

	aside {
		min-width: 0;
		padding: 1.5rem 1.25rem;
		background: var(--light);
		color: var(--dark);
        width: 38rem;
	}

	aside h2 {
		margin-bottom: 1rem;
		font-size: 1rem;
	}

	aside p {
		font-size: 0.9rem;
		line-height: 1.3;
	}

	.reference-section {
		margin-top: 2rem;
	}

	aside h3 {
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
		font-weight: 400;
	}

	.reference-section p + p {
		margin-top: 0.75rem;
	}

    .diagram-container {
        display: flex;
        flex-direction: column;
        gap:8px;
    }

</style>
