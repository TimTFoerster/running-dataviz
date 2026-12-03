<!-- src/routes/olympiapark/+page.svelte -->
<script lang="ts">
	import RunTile from './RunTile.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
	import { runTracks } from '#lib/runTracks.ts';

	interface RunMetrics {
		avg_pace_min_km: number;
		distance_km: number;
		avg_heart_rate: number;
		avg_cadence_spm: number;
	}

	interface RunAnalysis {
		run_id: string;
		summary: RunMetrics;
	}

	interface RunData {
		id: string;
		label?: string;
		svg: string;
		analysis?: RunAnalysis;
	}

	const analysisByRunId = new Map(
		(runsAnalysis as RunAnalysis[]).map((analysis) => [analysis.run_id, analysis])
	);
	const defaultRuns: RunData[] = runTracks.map(({ id, svg }) => ({
		id,
		svg,
		analysis: analysisByRunId.get(id)
	}));

	let {
		selectedRunId,
		onSelectRun,
		onHoverRun,
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		runs = defaultRuns
	}: {
		selectedRunId: string | null;
		onSelectRun: (id: string) => void;
		onHoverRun: (id: string | null) => void;
		color?: string;
		tileColor?: string;
		runs?: RunData[];
	} = $props();

	const metricRange = (key: keyof RunMetrics) => {
		const values = runs.flatMap((run) => (run.analysis ? [run.analysis.summary[key]] : []));
		return { min: Math.min(...values), max: Math.max(...values) };
	};

	const metricRanges = $derived({
		avg_pace_min_km: metricRange('avg_pace_min_km'),
		distance_km: metricRange('distance_km'),
		avg_heart_rate: metricRange('avg_heart_rate'),
		avg_cadence_spm: metricRange('avg_cadence_spm')
	});
</script>

<section class="runs-grid" style:--grid-color={color} style:--tile-color={tileColor}>
	{#each runs as run (run.id)}
		<RunTile
			{run}
			{metricRanges}
			{tileColor}
			selected={selectedRunId === run.id}
			onSelect={onSelectRun}
			onHover={onHoverRun}
		/>
	{/each}
</section>

<style>
	.runs-grid {
		display: grid;
		grid-template-columns: repeat(4, var(--item-size));
		grid-auto-rows: var(--item-size);
		align-content: start;
		gap: var(--grid-gap);
		padding: 0 var(--grid-padding-x) var(--grid-padding-y);
		background-color: var(--grid-color);
		transform: translateY(var(--scroll-compensation));
		margin-top: 3px;
		margin-bottom: var(--scroll-compensation);
	}
</style>
