<script>
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { COLOR_VARS } from '#lib/constants.js';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
	import { runTracks } from '#lib/runTracks';

	const subtitles = [
		'Alle Läufe, die ich im und um den Olympia-park gemacht habe.',
		'Bewege die Maus über einen Lauf, um Infos anzuzeigen.'
	];

	let selectedRunId = $state(null);
	let hoveredRunId = $state(null);
	const analysisByRunId = new Map(runsAnalysis.map((run) => [run.run_id, run]));
	const artworks = new Map(
		runsAnalysis.flatMap((run) => run.songs_played.map((song) => [song.track_id, song.cover_url]))
	);
	const activeRunId = $derived(hoveredRunId ?? selectedRunId);
	const activeRun = $derived(activeRunId ? analysisByRunId.get(activeRunId) : undefined);

	function toggleSelectedRun(runId) {
		selectedRunId = selectedRunId === runId ? null : runId;
	}

	function setHoveredRun(runId) {
		hoveredRunId = runId;
	}
</script>

<header>
	<Header />
</header>

<main>
	<DataHeader
		title="Meine kleine Olympiade"
		{subtitles}
		color={COLOR_VARS.blue}
		tracks={runTracks}
		{activeRunId}
	/>
	<DataGrid {selectedRunId} onSelectRun={toggleSelectedRun} onHoverRun={setHoveredRun} />
</main>

<Footer />

<SongsList songs={activeRun?.songs_played ?? null} {artworks} />

<style>
	main {
		background-color: var(--blue);
	}
</style>
