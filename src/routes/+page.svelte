<script>
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { COLOR_VARS } from '#lib/constants.js';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';

	let selectedRunId = $state(null);
	let hoveredRunId = $state(null);
	const analysisByRunId = new Map(runsAnalysis.map((run) => [run.run_id, run]));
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

<aside class="aside-left">
	Alle Läufe, die ich im Rahmen des Trainings im Olympiapark gemacht habe. Bewege die Maus auf einen
	Lauf für mehr Infos.
</aside>

<main>
	<DataHeader
		title="Meine kleine Olympiade"
		subtitles={['Haupttrainingsort', 'im und um den Olympiapark München']}
		color={COLOR_VARS.blue}
	/>
	<DataGrid {selectedRunId} onSelectRun={toggleSelectedRun} onHoverRun={setHoveredRun} />
</main>

<Footer />

<SongsList songs={activeRun?.songs_played ?? null} />

<style>
	main {
		background-color: var(--blue);
	}
</style>
