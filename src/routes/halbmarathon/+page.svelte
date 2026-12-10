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
	import { HALF_MARATHON_METERS_PER_UNIT, halfMarathonTracks } from '#lib/runTracks.ts';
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
	>
		<RunMap
			tracks={halfMarathonTracks}
			activeRunId={activeLap?.id}
			trackOpacity={1}
			trackStrokeWidth={10}
			highlightColor={colors.secondary}
			hideOthers={false}
			drawSpeed={1}
			metersPerUnit={HALF_MARATHON_METERS_PER_UNIT}
			ariaLabel="Strecke meines Halbmarathons im Englischen Garten, Runde für Runde."
		/>
		{#snippet legend()}
			<MetricLegend color={colors.primary} tileColor={colors.secondary} />
		{/snippet}
	</DataHeader>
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

<SongsList run={activeLap ?? halfMarathon} paceColor={getMetricColors([colors.primary, colors.secondary]).pace} />

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        flex: none;
	}
</style>
