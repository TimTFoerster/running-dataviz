<script lang="ts">
	import type { PageId } from './ShowMoreTile.svelte';
	import TileGrid from './TileGrid.svelte';
	import SongTile, { SONG_METRIC_KEYS, type SongMetricKey } from './SongTile.svelte';
	import SongFeaturesTile, { AUDIO_FEATURE_KEYS } from './SongFeaturesTile.svelte';
	import {
		allSongs,
		beatTempo,
		SONG_FILTERS,
		type BeatMetric,
		type SongFilter,
		type SongItem
	} from '#lib/songs.ts';
	import {
		getMetricColors,
		getRange,
		sortAndLimit,
		type AudioFeatureKey,
		type MetricRange,
		type SortDirection
	} from '#lib/metrics.ts';

	type SortKey =
		| 'label'
		| 'playCount'
		| 'paceDelta'
		| 'paceVsUsual'
		| 'cadenceVsBpm'
		| 'heartRateVsBpm'
		| SongMetricKey
		| AudioFeatureKey;
	type TimelineMetricKey = Exclude<SongMetricKey, 'bpm'>;
	const TIMELINE_METRIC_KEYS: TimelineMetricKey[] = ['pace', 'heartRate', 'cadence'];

	/** Share of extreme timeline values ignored when scaling the lines. */
	const RANGE_TRIM = 0.02;

	/**
	 * One scale per metric over all songs, not just the shown ones, so lines read the same in
	 * every grid (a top-6 grid and the full grid of a page alike). The usual pace shares the pace
	 * scale, and the song beats share the scale they're compared with (cadence or heart rate),
	 * so neither gets cut off.
	 */
	const TIMELINE_RANGES = (() => {
		const withTimeline = allSongs.filter((song) => song.timeline);
		const values = (key: TimelineMetricKey) =>
			withTimeline.flatMap((song) => {
				const timeline = song.timeline!;
				if (key === 'pace')
					return [
						...timeline.pace,
						...(timeline.comparedPace ?? []),
						...(timeline.usualPace ?? [])
					];
				const beat = beatTempo(song, key);
				return beat === null ? timeline[key] : [...timeline[key], beat];
			});
		return Object.fromEntries(
			TIMELINE_METRIC_KEYS.map((key) => [key, getRange(values(key), RANGE_TRIM)])
		) as Record<TimelineMetricKey, MetricRange>;
	})();

	let {
		moreLink,
		filter = 'played',
		songs,
		selectedId = $bindable(null),
		hoveredId = $bindable(null),
		activeSong = $bindable(undefined),
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		sortBy = 'pace',
		sortDirection = 'asc',
		limit = null,
		metrics = SONG_METRIC_KEYS,
		variant = 'timeline',
		features = AUDIO_FEATURE_KEYS,
		beatOf = 'cadence'
	}: {
		/** Which songs to show (see SONG_FILTERS); ignored when `songs` is given. */
		filter?: SongFilter;
		songs?: SongItem[];
		selectedId?: string | null;
		hoveredId?: string | null;
		/** The hovered song, or else the selected one. */
		activeSong?: SongItem | undefined;
		color?: string;
		tileColor?: string;
		sortBy?: SortKey | null;
		sortDirection?: SortDirection;
		limit?: number | null;
		/** Metrics shown on each tile, e.g. ['pace'] or ['pace', 'heartRate']. Defaults to all. */
		metrics?: SongMetricKey[];
		/**
		 * `timeline`: my pace, heart rate and cadence as lines over the song (SongTile).
		 * `features`: the song's audio features as bars (SongFeaturesTile).
		 */
		variant?: 'timeline' | 'features';
		/** Audio features shown as bars in the `features` variant, in this order. */
		features?: AudioFeatureKey[];
		/** What the song's BPM line is compared with: drawn on that metric's scale and in its color. */
		beatOf?: BeatMetric;
		/** Adds a last tile linking to this page ("Mehr anzeigen"). */
		moreLink?: PageId;
	} = $props();

	const sourceSongs = $derived(songs ?? allSongs.filter(SONG_FILTERS[filter]));

	function getSortValue(song: SongItem, key: SortKey) {
		if (key === 'label') return song.label;
		if (key === 'playCount') return song.playCount;
		if (key === 'paceDelta') return song.comparison.paceDelta;
		if (key === 'paceVsUsual') return song.paceVsUsual?.delta ?? null;
		if (key === 'cadenceVsBpm') return song.cadenceVsBpm;
		if (key === 'heartRateVsBpm') return song.heartRateVsBpm;
		return song.summary[key];
	}

	const visibleSongs = $derived(
		sortAndLimit(
			sourceSongs,
			sortBy && ((song) => getSortValue(song, sortBy)),
			sortDirection,
			limit
		)
	);

	const timelineRanges = $derived({ ...TIMELINE_RANGES, bpm: TIMELINE_RANGES[beatOf] });

	// Shares (energy, valence, danceability) are on a fixed 0–1 scale; BPM spans the shown songs.
	const featureRanges = $derived.by((): Record<AudioFeatureKey, MetricRange> => {
		const share = { min: 0, max: 1 };
		const bpms = visibleSongs.flatMap((song) => song.summary.bpm ?? []);
		return {
			bpm: bpms.length > 0 ? getRange(bpms) : share,
			energy: share,
			valence: share,
			danceability: share
		};
	});

	const metricColors = $derived(getMetricColors([color, tileColor]));
</script>

<TileGrid
	{moreLink}
	items={visibleSongs}
	bind:selectedId
	bind:hoveredId
	bind:activeItem={activeSong}
	{color}
	{tileColor}
>
	{#snippet tile(song, tileProps)}
		{#if variant === 'features'}
			<SongFeaturesTile {song} {featureRanges} {metricColors} {features} {...tileProps} />
		{:else}
			<SongTile {song} {timelineRanges} {metricColors} metricKeys={metrics} {beatOf} {...tileProps} />
		{/if}
	{/snippet}
</TileGrid>
