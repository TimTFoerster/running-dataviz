<!-- src/routes/olympiapark/+page.svelte -->
<script lang="ts">
	import RunTile from './RunTile.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis_old2.json';
	import { runTracks } from '#lib/runTracks.ts';
	import { BASE_COLORS } from '#lib/constants.js';

	interface RunMetrics {
		avg_pace_min_km: number | null;
		distance_km: number;
		avg_heart_rate: number;
		avg_cadence_spm: number;
		play_count?: number;
	}

	interface RunAnalysis {
		run_id: string;
		summary: RunMetrics;
		songs_played?: unknown[];
	}

	interface RunData {
		id: string;
		label?: string;
		svg: string;
		image?: string;
		analysis?: RunAnalysis;
		hasMusic: boolean;
	}

	type MetricKey = 'pace' | 'distance' | 'heartRate' | 'cadence';

	const analysisByRunId = new Map(
		(runsAnalysis as RunAnalysis[]).map((analysis) => [analysis.run_id, analysis])
	);
	const defaultRuns: RunData[] = runTracks.map(({ id, svg }) => ({
		id,
		svg,
		analysis: analysisByRunId.get(id),
		hasMusic: Boolean(analysisByRunId.get(id)?.songs_played?.length)
	}));

	let {
		selectedRunId,
		onSelectRun,
		onHoverRun,
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		showDistanceBestMarker = true,
		runs = defaultRuns
	}: {
		selectedRunId: string | null;
		onSelectRun: (id: string) => void;
		onHoverRun: (id: string | null) => void;
		color?: string;
		tileColor?: string;
		showDistanceBestMarker?: boolean;
		runs?: RunData[];
	} = $props();

	let hoveredRunId = $state<string | null>(null);
	let hoveredMetric = $state<MetricKey | null>(null);

	function handleHoverRun(id: string | null) {
		hoveredRunId = id;
		if (!id) hoveredMetric = null;
		onHoverRun(id);
	}

	const metricRange = (key: keyof RunMetrics) => {
		const values = runs.flatMap((run) => {
			const summary = run.analysis?.summary;
			const value =
				key === 'distance_km' ? (summary?.play_count ?? summary?.distance_km) : summary?.[key];
			return typeof value === 'number' && Number.isFinite(value) ? [value] : [];
		});

		if (values.length === 0) {
			throw new Error(`No valid values available for metric ${key}`);
		}

		return { min: Math.min(...values), max: Math.max(...values) };
	};

	const metricRanges = $derived({
		avg_pace_min_km: metricRange('avg_pace_min_km'),
		distance_km: metricRange('distance_km'),
		avg_heart_rate: metricRange('avg_heart_rate'),
		avg_cadence_spm: metricRange('avg_cadence_spm')
	});

	const metricColors = $derived.by(() => {
		const availableColors = BASE_COLORS.filter(
			(baseColor) => baseColor !== color && baseColor !== tileColor
		);
		const [pace, distance, heartRate, cadence] = availableColors;

		if (!pace || !distance || !heartRate || !cadence) {
			throw new Error('At least four meter colors must remain after excluding page colors');
		}

		return { pace, distance, heartRate, cadence };
	});
</script>

<section class="runs-grid" style:--grid-color={color} style:--tile-color={tileColor}>
	{#each runs as run (run.id)}
		<RunTile
			{run}
			{metricRanges}
			{metricColors}
			{tileColor}
			{showDistanceBestMarker}
			selected={selectedRunId === run.id}
			onSelect={onSelectRun}
			onHover={handleHoverRun}
			onHoverMetric={(metric: MetricKey | null) => (hoveredMetric = metric)}
			previewMetric={hoveredRunId !== run.id ? hoveredMetric : null}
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
		transform: translateY(0);
		margin-top: 3px;
		margin-bottom: 0;
	}
</style>
