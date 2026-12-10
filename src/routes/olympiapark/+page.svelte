<script lang="ts">
	import { getMetricColors } from '#lib/metrics.ts';
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import RunMap from '#lib/components/RunMap.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { olympiaparkPageLandmarks, runTracks } from '#lib/runTracks.ts';
	import { olympiaparkMilestones, type RunItem } from '#lib/runs.ts';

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
		title="Training im Olympiapark"
		{subtitles}
		color={colors.primary}
	>
		<RunMap
			tracks={runTracks}
			annotations={olympiaparkPageLandmarks}
			activeRunId={activeRun?.id}
			trackStrokeWidth={4}
			highlightStrokeWidth={8}
			highlightColor={colors.secondary}
			hideOthers={false}
			annotationColor="var(--light)"
			annotationStyle="plain"
		/>
		{#snippet legend()}
			<MetricLegend color={colors.primary} tileColor={colors.secondary} />
		{/snippet}
	</DataHeader>
    <DataList color={colors.primary}>
        <RunsGrid
            bind:activeRun
            color={colors.primary}
            tileColor={colors.secondary}
            milestones={olympiaparkMilestones}
        />
    </DataList>
</main>

<SongsList run={activeRun} paceColor={getMetricColors([colors.primary, colors.secondary]).pace} />

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        flex: none;
	}
</style>
