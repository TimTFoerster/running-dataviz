<script lang="ts">
	import TileGrid from './TileGrid.svelte';
	import SongFeaturesTile, { AUDIO_FEATURE_KEYS } from './SongFeaturesTile.svelte';
	import { artistRuns, type ArtistRun } from '#lib/artistRuns.ts';
	import {
		getMetricColors,
		getRange,
		type AudioFeatureKey,
		type MetricRange
	} from '#lib/metrics.ts';

	let {
		activeRun = $bindable(undefined),
		color,
		tileColor
	}: {
		/** The hovered run, or else the selected one. */
		activeRun?: ArtistRun | undefined;
		color: string;
		tileColor: string;
	} = $props();

	const metricColors = $derived(getMetricColors([color, tileColor]));

	// As in SongsGrid: shares on a fixed 0–1 scale, BPM over the shown runs.
	const featureRanges: Record<AudioFeatureKey, MetricRange> = (() => {
		const share = { min: 0, max: 1 };
		const bpms = artistRuns.flatMap((run) => run.summary.bpm ?? []);
		return {
			bpm: bpms.length > 0 ? getRange(bpms) : share,
			energy: share,
			valence: share,
			danceability: share
		};
	})();
</script>

<TileGrid items={artistRuns} bind:activeItem={activeRun} {color} {tileColor}>
	{#snippet tile(run, tileProps)}
		<SongFeaturesTile
			song={run}
			{featureRanges}
			{metricColors}
			features={AUDIO_FEATURE_KEYS}
			{...tileProps}
		/>
	{/snippet}
</TileGrid>
