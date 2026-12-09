<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { halfMarathonTracks } from '#lib/runTracks.ts';
	import { halfMarathon, halfMarathonLaps, type RunItem } from '#lib/runs.ts';

	const colors = PAGE_COLORS.halbmarathon;
	const subtitles = [
		`21,1 km im Englischen Garten 1:56:20`,
		'Bewege die Maus über eine Runde, um ihre Werte anzuzeigen.'
	];

	let activeLap = $state<RunItem>();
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
		activeRunId={activeLap?.id ?? null}
		trackOpacity={1}
        hasImage={true}
	/>
    <DataList color={colors.primary}>
        <RunsGrid
            runs={halfMarathonLaps}
            bind:activeRun={activeLap}
            color={colors.primary}
            tileColor={colors.secondary}
            showDistanceBestMarker={false}
        />
    </DataList>
</main>

<SongsList
	songs={activeLap?.songs ?? halfMarathon.songs}
	runStartTime={activeLap?.startTime ?? halfMarathon.startTime}
/>

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}
</style>
