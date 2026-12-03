<!-- src/routes/olympiapark/+page.svelte -->
<script lang="ts">
	import RunTile from './RunTile.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';

	interface RunAnalysis {
		run_id: string;
		summary: {
			avg_pace_min_km: number;
			distance_km: number;
			avg_heart_rate: number;
			avg_cadence_spm: number;
		};
	}

	const metricRange = (key: keyof RunAnalysis['summary']) => {
		const values = (runsAnalysis as RunAnalysis[]).map((analysis) => analysis.summary[key]);
		return { min: Math.min(...values), max: Math.max(...values) };
	};

	const metricRanges = {
		avg_pace_min_km: metricRange('avg_pace_min_km'),
		distance_km: metricRange('distance_km'),
		avg_heart_rate: metricRange('avg_heart_rate'),
		avg_cadence_spm: metricRange('avg_cadence_spm')
	};

	interface RunData {
		id: string;
		svg: string;
		analysis?: RunAnalysis;
	}

	let {
		selectedRunId,
		onSelectRun,
		onHoverRun
	}: {
		selectedRunId: string | null;
		onSelectRun: (id: string) => void;
		onHoverRun: (id: string | null) => void;
	} = $props();

	const analysisByRunId = new Map(
		(runsAnalysis as RunAnalysis[]).map((analysis) => [analysis.run_id, analysis])
	);

	const svgModules = import.meta.glob('#lib/assets/runs/*.svg', {
		eager: true,
		query: '?raw',
		import: 'default'
	}) as Record<string, string>;

	const runs: RunData[] = Object.entries(svgModules)
		.sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
		.map(([path, svg]) => {
			const id = path.split('/').pop()?.replace('.svg', '') ?? '';
			return {
				id,
				svg,
				analysis: analysisByRunId.get(id)
			};
		});
</script>

<section class="runs-grid">
	{#each runs as run (run.id)}
		<RunTile
			{run}
			{metricRanges}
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
		background-color: var(--blue);
		transform: translateY(var(--scroll-compensation));
        margin-top: 3px;
		margin-bottom: var(--scroll-compensation);
	}
</style>
