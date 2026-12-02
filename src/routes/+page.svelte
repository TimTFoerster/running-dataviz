<script>
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { COLOR_VARS } from '#lib/constants.js';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import Footer from '#lib/components/Footer.svelte';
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

<aside class="aside-right songs-aside" aria-label="Songs von diesem Lauf">
	<h2>Songs von diesem Lauf</h2>
	{#if activeRun}
		{#if activeRun.songs_played.length > 0}
			<ul class="songs-list">
				{#each activeRun.songs_played as song, index (`${song.track_id}-${index}`)}
					<li class="song">
						<span class="song-art" aria-hidden="true"></span>
						<span class="song-details">
							<span class="song-title">{song.track_name}</span>
							<span class="song-artist">{song.artist}</span>
						</span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="songs-empty">Für diesen Lauf sind keine Songs erfasst.</p>
		{/if}
	{:else}
		<p class="songs-empty">Fahre über einen Lauf, um die Songs zu sehen.</p>
	{/if}
</aside>

<style>
	.songs-aside h2 {
		margin-bottom: 0.75rem;
	}

	.songs-aside {
		max-height: calc(100vh - var(--header-current-height) - var(--data-header-height));
		min-height: 0;
		overflow-y: auto;
	}

	.songs-list {
		display: grid;
		gap: 0.75rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.song {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		gap: 0.5rem;
		align-items: center;
	}

	.song-art {
		aspect-ratio: 1;
		background-color: #d9d9d9;
	}

	.song-details {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.song-title,
	.song-artist {
		overflow-wrap: anywhere;
	}

	.song-artist,
	.songs-empty {
		font-size: 0.8rem;
	}

	.songs-empty {
		margin: 0;
	}

	main {
		background-color: var(--blue);
	}
	main {
		background-color: var(--blue);
	}
</style>
