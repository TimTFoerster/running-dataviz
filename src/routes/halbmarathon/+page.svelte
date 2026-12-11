<script lang="ts">
	import {
		formatPace,
		getMetricColors,
		type RunMetricKey,
		type SortDirection
	} from '#lib/metrics.ts';
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import RunMap from '#lib/components/RunMap.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import NextChapterLink from '#lib/components/NextChapterLink.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { HALF_MARATHON_METERS_PER_UNIT, halfMarathonTracks } from '#lib/runTracks.ts';
	import {
		HALF_MARATHON_RUN_ID,
		HALF_MARATHON_TIME,
		halfMarathon,
		halfMarathonLaps,
		runsAnalysis,
		type RunItem
	} from '#lib/runs.ts';

	const colors = PAGE_COLORS.halbmarathon;
	const subtitles = [
		'Am 5. Juli 2026 bin ich meinen ersten Halbmarathon gelaufen, im Englischen Garten.',
		'Bewege die Maus über eine Runde, um ihre Werte anzuzeigen.'
	];
	const summary = runsAnalysis.find((run) => run.run_id === HALF_MARATHON_RUN_ID)!.summary;
	/** Songs repeat across laps in the data: count each once. */
	const songCount = new Set(halfMarathon.songs.map((song) => song.track_id)).size;

	let activeLap = $state<RunItem>();

	/** Order of the laps, chosen in the legend: as run, or by a metric. */
	let sortBy = $state<'date' | RunMetricKey>('date');
	let sortDirection = $state<SortDirection>('asc');
</script>

<svelte:head>
	<title>Der Halbmarathon – Meine kleine Olympiade</title>
</svelte:head>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader title="Halbmarathon" {subtitles} color={colors.primary}>
		{#snippet stats()}
			<dl class="stats" aria-label="Zusammenfassung">
				<div><dt>km</dt><dd>21,1</dd></div>
				<div><dt>Stunden</dt><dd>{HALF_MARATHON_TIME}</dd></div>
				<div><dt>min/km im Schnitt</dt><dd>{formatPace(summary.avg_pace_min_km)}</dd></div>
				<div><dt>Songs</dt><dd>{songCount}</dd></div>
			</dl>
		{/snippet}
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
			<MetricLegend
				color={colors.primary}
				tileColor={colors.secondary}
				defaultSort={{ key: 'date', label: 'Runde', icon: 'flag', direction: 'asc' }}
				bind:sortBy
				bind:sortDirection
			/>
		{/snippet}
	</DataHeader>
	<DataList color={colors.primary}>
		<RunsGrid
			{sortBy}
			{sortDirection}
			runs={halfMarathonLaps}
			bind:activeRun={activeLap}
			color={colors.primary}
			tileColor={colors.secondary}
			showDistanceBestMarker={false}
		/>
		<NextChapterLink page="halbmarathon" />
	</DataList>
</main>

<SongsList
	run={activeLap ?? halfMarathon}
	paceColor={getMetricColors([colors.primary, colors.secondary]).pace}
	highlightColor={colors.secondary}
/>

<style>
	main {
		background-color: var(--page-primary);
		display: flex;
		flex-direction: row;
		flex: none;
	}

	/* Two by two, numbers right-aligned above their units. */
	.stats {
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 1rem 2rem;
		margin: 0;
		text-align: right;
	}

	.stats div {
		display: flex;
		flex-direction: column-reverse;
	}

	.stats dd {
		margin: 0;
		font-size: 2.25rem;
		line-height: 1;
	}

	.stats dt {
		margin-top: 0.3rem;
		font-size: 0.85rem;
	}
</style>
