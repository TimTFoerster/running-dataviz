<script lang="ts">
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import RunMap from '#lib/components/RunMap.svelte';
	import RunsGrid from '#lib/components/RunsGrid.svelte';
	import FatigueRidgeline from '#lib/components/FatigueRidgeline.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import { getMetricColors } from '#lib/metrics.ts';
	import { olympiaparkPageLandmarks, runTracks } from '#lib/runTracks.ts';
	import { olympiaparkMilestones, type RunItem } from '#lib/runs.ts';

	const colors = PAGE_COLORS.training;
	const metricColors = getMetricColors([colors.primary, colors.secondary]);

	/** Run hovered in the story; wins over the grid. */
	let storyRun = $state<RunItem>();
	let gridRun = $state<RunItem>();
	const activeRun = $derived(storyRun ?? gridRun);
</script>

<ChapterPage
	page="training"
	lead="Von Januar bis September bin ich fast alle Trainingsläufe im Olympiapark gelaufen. Wie schnell war ich, und was passiert im Laufe eines Laufs mit Puls, Schritten und Tempo?"
>
	<StorySection
		title="Meine schnellsten Läufe"
		subtitle="Sortiert nach Pace"
		description="Pace: Geschwindigkeit eines Läufers in Minuten pro Kilometer. Je niedriger die Zahl, desto schneller."
	>
		{#snippet aside()}
			<MetricLegend color={colors.primary} tileColor={colors.secondary} />
		{/snippet}
		<RunsGrid
			bind:activeRun={storyRun}
			color={colors.primary}
			tileColor={colors.secondary}
			sortBy="pace"
			limit={5}
		/>
	</StorySection>

	<StorySection
		title="Ermüdung im Lauf"
		subtitle="Puls, Kadenz und Pace je Zehntel der Strecke"
		description="Wie verteilen sich Puls, Schrittfrequenz und Pace am Anfang eines Laufs im Vergleich zum Ende? Steigt der Puls bei gleichem Tempo, ist das Herz-Drift; sinken Kadenz oder Pace, lassen die Beine nach. Das erste Zehntel enthält das Aufwärmen."
	>
		<FatigueRidgeline {metricColors} />
	</StorySection>

	{#snippet explore()}
		<StorySection
			title="Alle Läufe"
			description="Alle Läufe im und um den Olympiapark. Bewege die Maus über einen Lauf, um ihn auf der Karte und seine Songs zu sehen."
		>
			{#snippet aside()}
				<div class="map">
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
				</div>
				<MetricLegend color={colors.primary} tileColor={colors.secondary} />
			{/snippet}
			<RunsGrid
				bind:activeRun={gridRun}
				color={colors.primary}
				tileColor={colors.secondary}
				milestones={olympiaparkMilestones}
			/>
		</StorySection>
	{/snippet}

	{#snippet aside()}
		<SongsList run={activeRun} paceColor={metricColors.pace} />
	{/snippet}
</ChapterPage>

<style>
	/* The map fills the text column, keeping room on the left for its labels. */
	.map {
		--annotation-gutter: 5rem;
		width: 100%;
		margin: 1rem 0;
		padding-left: var(--annotation-gutter);
	}

	.map :global(.run-map) {
		width: 100%;
		height: auto;
	}
</style>
