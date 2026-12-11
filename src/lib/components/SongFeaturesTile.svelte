<script lang="ts" module>
	import type { AudioFeatureKey } from '#lib/metrics.ts';

	export const AUDIO_FEATURE_KEYS: AudioFeatureKey[] = ['bpm', 'energy', 'valence', 'danceability'];

	/** What a features tile shows: a song, or e.g. a run with its songs' average features. */
	export interface FeaturesItem {
		id: string;
		label: string;
		/** Second line of the accessible name, e.g. the artist. */
		artist: string;
		image: string | null;
		summary: Record<AudioFeatureKey, number | null>;
	}
</script>

<script lang="ts">
	import type { TileProps } from './TileGrid.svelte';
	import MeterBars, { type Meter } from './MeterBars.svelte';
	import {
		METRICS,
		getHoveredMetric,
		metricScale,
		type MetricColors,
		type MetricRange
	} from '#lib/metrics.ts';

	/** Bar heights in %: the lowest value gets a stub, the highest fills the tile. */
	const MIN_METER = 20;

	let {
		song,
		featureRanges,
		metricColors,
		features = AUDIO_FEATURE_KEYS,
		selected,
		previewMetric = null,
		onSelect,
		onHover,
		onHoverMetric
	}: TileProps & {
		song: FeaturesItem;
		/** Scale per feature: 0 to 1 for the shares, the shown songs' range for BPM. */
		featureRanges: Record<AudioFeatureKey, MetricRange>;
		metricColors: MetricColors;
		/** Features to show as bars, in this order. */
		features?: AudioFeatureKey[];
	} = $props();

	const format = (key: AudioFeatureKey, value: number | null) => {
		if (value === null) return { display: '–', accessible: 'nicht verfügbar' };
		if (key === 'bpm')
			return { display: `${Math.round(value)}`, accessible: `${Math.round(value)} BPM` };
		const percent = Math.round(value * 100);
		return { display: `${percent}`, accessible: `${percent} %` };
	};

	const meters = $derived(
		features.map((key): Meter => {
			const value = song.summary[key];
			const { display, accessible } = format(key, value);
			return {
				key,
				label: METRICS[key].label,
				icon: METRICS[key].icon,
				iconUrl: METRICS[key].iconUrl,
				value: display,
				accessibleValue: accessible,
				height:
					value === null ? MIN_METER : metricScale(featureRanges[key], [MIN_METER, 100])(value),
				color: metricColors[key]
			};
		})
	);
</script>

<button
	type="button"
	class="song-features-tile meter-tile"
	class:selected
	class:metric-preview={previewMetric !== null}
	aria-label={`${song.label} – ${song.artist}: ${meters.map((meter) => `${meter.label} ${meter.accessibleValue}`).join(', ')}${selected ? ', ausgewählt' : ''}`}
	aria-pressed={selected}
	onclick={() => onSelect(song.id)}
	onpointerenter={() => onHover(song.id)}
	onpointermove={(event) => onHoverMetric(getHoveredMetric(event.target))}
	onpointerleave={() => onHover(null)}
	onfocus={() => onHover(song.id)}
	onblur={() => onHover(null)}
>
	{#if song.image}
		<img class="cover" src={song.image} alt="" loading="lazy" decoding="async" />
	{/if}
	<MeterBars {meters} {previewMetric} ariaLabel="Audio-Features" />
</button>

<style>
	.song-features-tile {
		position: relative;
		aspect-ratio: 1 / 1;
		width: 100%;
		padding: 0;
		border: 0;
		background-color: var(--tile-color);
		overflow: hidden;
		cursor: pointer;
		font: inherit;
	}

	.song-features-tile.selected {
		outline: 3px solid var(--light);
		outline-offset: 0px;
		z-index: 1;
	}

	/* Full brightness: the bars sit on solid color, not on the artwork. */
	.cover {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
