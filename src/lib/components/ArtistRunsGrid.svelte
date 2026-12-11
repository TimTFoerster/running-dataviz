<script lang="ts">
	import TileGrid from './TileGrid.svelte';
	import SongFeaturesTile, { AUDIO_FEATURE_KEYS } from './SongFeaturesTile.svelte';
	import { artistRuns, type ArtistRun } from '#lib/artistRuns.ts';
	import { songBpmRange } from '#lib/songs.ts';
	import {
		getMetricColors,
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

	// As in SongsGrid: shares on a fixed 0–1 scale, BPM on the same scale as the song tiles.
	const featureRanges: Record<AudioFeatureKey, MetricRange> = {
		bpm: songBpmRange,
		energy: { min: 0, max: 1 },
		valence: { min: 0, max: 1 },
		danceability: { min: 0, max: 1 }
	};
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
