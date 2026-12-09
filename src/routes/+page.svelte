<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import OppositeDiagram from '#lib/components/OppositeDiagram.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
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

	interface SongPlay {
		track_id: string;
		track_name: string;
		artist: string;
		genre: string | null;
		subgenre: string | null;
		skipped: boolean;
		run_avg_pace_min_km: number | null;
		start_ts: string;
	}

	interface SongContext {
		location: string;
		activity: string;
		startTime: string;
	}

	interface SongDetailsData {
		label: string;
		artist: string;
		genre: string;
		analysis: { summary: { avg_pace_min_km: number | null } };
		playCount: number;
		runCount: number;
		contexts: SongContext[];
	}

	interface RunSongs {
		run_id: string;
		songs_played: SongPlay[];
	}

	const totalDistanceKm = (runsAnalysis as RunSummary[]).reduce(
		(total, run) => total + run.summary.distance_km,
		0
	);
	let selectedRunId = $state<string | null>(null);
	let hoveredRunId = $state<string | null>(null);
	let hoveredSongId = $state<string | null>(null);
	let playedSongCount = $state(0);

	const analysisByRunId = new Map(runsAnalysis.map((run) => [run.run_id, run] as const));
	const songDetailsById = new Map<
		string,
		{
			firstPlay: SongPlay;
			paceValues: number[];
			completedPlayCount: number;
			runIds: Set<string>;
			contexts: SongContext[];
		}
	>();
	for (const run of runsAnalysis as RunSongs[]) {
		const seenInRun = new Set<string>();
		const isHalfMarathon = run.run_id === '456577483505';
		for (const song of run.songs_played) {
			if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
			seenInRun.add(song.track_id);

			const details = songDetailsById.get(song.track_id) ?? {
				firstPlay: song,
				paceValues: [],
				completedPlayCount: 0,
				runIds: new Set<string>(),
				contexts: []
			};
			if (
				typeof song.run_avg_pace_min_km === 'number' &&
				Number.isFinite(song.run_avg_pace_min_km)
			) {
				details.paceValues.push(song.run_avg_pace_min_km);
			}
			if (!song.skipped) {
				details.completedPlayCount += 1;
				details.runIds.add(run.run_id);
				details.contexts.push({
					location: isHalfMarathon ? 'Englischer Garten' : 'Olympiapark',
					activity: isHalfMarathon ? 'Halbmarathon' : 'Training',
					startTime: song.start_ts
				});
			}
			songDetailsById.set(song.track_id, details);
		}
	}
	const songDetailsByIdForDisplay = new Map<string, SongDetailsData>(
		[...songDetailsById].map(([id, details]) => {
			const genre = [details.firstPlay.genre, details.firstPlay.subgenre]
				.filter((value): value is string => Boolean(value))
				.join(' / ');
			const paceValues = details.paceValues;
			const avgPace =
				paceValues.length > 0
					? paceValues.reduce((total, value) => total + value, 0) / paceValues.length
					: null;

			return [
				id,
				{
					label: details.firstPlay.track_name,
					artist: details.firstPlay.artist,
					genre,
					analysis: { summary: { avg_pace_min_km: avgPace } },
					playCount: details.completedPlayCount,
					runCount: details.runIds.size,
					contexts: details.contexts
				}
			];
		})
	);
	const artworks = new Map(
		runsAnalysis.flatMap((run) =>
			run.songs_played.map((song) => [song.track_id, song.cover_url] as const)
		)
	);
	const activeRunId = $derived(hoveredRunId ?? selectedRunId);
	const activeRun = $derived(activeRunId ? analysisByRunId.get(activeRunId) : undefined);
	const activeSong = $derived(
		hoveredSongId ? songDetailsByIdForDisplay.get(hoveredSongId) : undefined
	);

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

{#if activeSong}
	<SongDetails
		{activeSong}
		ariaLabel="Details des Songs"
		width="35rem"
	/>
{:else}
	<SongsList
		songs={activeRun?.songs_played ?? null}
		runStartTime={activeRun?.start_time ?? null}
		{artworks}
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
