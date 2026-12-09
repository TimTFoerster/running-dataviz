<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { runTracks } from '#lib/runTracks.ts';
	import type { RunItem } from '#lib/runs.ts';

	const subtitles = [
		'Alle Läufe, die ich im und um den Olympia-park gemacht habe.',
		'Bewege die Maus über einen Lauf, um Infos anzuzeigen.'
	];
	const colors = PAGE_COLORS.olympiapark;

	let activeRun = $state<RunItem>();
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader
		title="Meine kleine Olympiade"
		{subtitles}
		color={colors.primary}
		tracks={runTracks}
		activeRunId={activeRun?.id ?? null}
		hasImage={true}
	/>
    <DataList color={colors.primary}>
        <RunsGrid bind:activeRun color={colors.primary} tileColor={colors.secondary} />
    </DataList>
</main>

<SongsList songs={activeRun?.songs ?? null} runStartTime={activeRun?.startTime ?? null} />

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}
</style>
