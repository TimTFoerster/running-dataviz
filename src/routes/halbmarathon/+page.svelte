<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
	import { halfMarathonTracks } from '#lib/runTracks.ts';
    import DataList from '#lib/components/DataList.svelte';

	const runId = '456577483505';
	const colors = PAGE_COLORS.halbmarathon;
	const runAnalysis = runsAnalysis.find((run) => run.run_id === runId);

	if (!runAnalysis) {
		throw new Error(`Missing analysis data for half-marathon run ${runId}`);
	}

	const halfMarathonRuns = halfMarathonTracks.map((track) => {
		const lapNumber = Number(track.id.match(/\d+$/)?.[0]);
		const lap = runAnalysis.laps.find((item) => item.lap === lapNumber);

		if (!lapNumber || !lap) {
			throw new Error(`Missing analysis data for ${track.id}`);
		}

		return {
			...track,
			label: `Halbmarathon, Runde ${lapNumber}`,
			hasMusic: lap.songs_in_lap.length > 0,
			analysis: {
				run_id: track.id,
				summary: {
					avg_pace_min_km: lap.avg_pace_min_km,
					distance_km: lap.distance_km,
					avg_heart_rate: lap.avg_heart_rate,
					avg_cadence_spm: lap.avg_cadence_spm
				}
			}
		};
	});

	const artworks = new Map(
		runsAnalysis.flatMap((run) => run.songs_played.map((song) => [song.track_id, song.cover_url]))
	);

	let selectedLapId = $state<string | null>(null);
	let hoveredLapId = $state<string | null>(null);
	const activeLapId = $derived(hoveredLapId ?? selectedLapId);
	const activeLapStartTime = $derived.by(() => {
		if (!activeLapId) return runAnalysis.start_time;

		const lapNumber = Number(activeLapId.match(/\d+$/)?.[0]);
		const activeLap = runAnalysis.laps.find((lap) => lap.lap === lapNumber);

		if (!lapNumber || !activeLap) {
			throw new Error(`Missing analysis data for active lap ${activeLapId}`);
		}

		return activeLap.start_time;
	});
	const displayedSongs = $derived.by(() => {
		if (!hoveredLapId) return runAnalysis.songs_played;

		const lapNumber = Number(hoveredLapId.match(/\d+$/)?.[0]);
		const hoveredLap = runAnalysis.laps.find((lap) => lap.lap === lapNumber);

		if (!lapNumber || !hoveredLap) {
			throw new Error(`Missing analysis data for hovered lap ${hoveredLapId}`);
		}

		const lapSongNames = new Set(hoveredLap.songs_in_lap);
		return runAnalysis.songs_played.filter((song) => lapSongNames.has(song.track_name));
	});

	const subtitles = [
		`21,1 km im Englischen Garten 1:56:20`,
		'Bewege die Maus über eine Runde, um ihre Werte anzuzeigen.'
	];

	function toggleSelectedLap(lapId: string) {
		selectedLapId = selectedLapId === lapId ? null : lapId;
	}
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader
		title="Halbmarathon"
		{subtitles}
		color={colors.primary}
		tracks={halfMarathonTracks}
		activeRunId={activeLapId}
		trackOpacity={1}
        hasImage={true}
	/>
    <DataList color={colors.primary}>
        <DataGrid
            selectedRunId={selectedLapId}
            onSelectRun={toggleSelectedLap}
            onHoverRun={(id) => (hoveredLapId = id)}
            runs={halfMarathonRuns}
            color={colors.primary}
            tileColor={colors.secondary}
            showDistanceBestMarker={false}
        />
    </DataList>
</main>

<SongsList songs={displayedSongs} runStartTime={activeLapStartTime} {artworks} />

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}
</style>
