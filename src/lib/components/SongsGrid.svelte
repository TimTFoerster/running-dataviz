<script lang="ts">
	import type { PageId } from './ShowMoreTile.svelte';
	import TileGrid from './TileGrid.svelte';
	import SongTile, { SONG_METRIC_KEYS, type SongMetricKey } from './SongTile.svelte';
	import SongFeaturesTile, { AUDIO_FEATURE_KEYS } from './SongFeaturesTile.svelte';
	import {
		allSongs,
		beatTempo,
		songBpmRange,
		SONG_FILTERS,
		type BeatMetric,
		type SongFilter,
		type SongItem
	} from '#lib/songs.ts';
	import {
		getMetricColors,
		getRange,
		type MetricKey,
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
		beatOf = 'cadence',
		rangeTrim = {},
		showUsualPace = true,
		bpmColor = undefined,
		linesOnHover = false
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
		/**
		 * Share of extreme values ignored when scaling a metric's lines, instead of RANGE_TRIM
		 * (e.g. `{ heartRate: 0.1 }`). Higher spreads the lines out; values beyond the edge are
		 * drawn at the edge.
		 */
		rangeTrim?: Partial<Record<TimelineMetricKey, number>>;
		/** Draw my usual pace on the tiles as a dashed line (see SongTile). */
		showUsualPace?: boolean;
		/** Color of the song's BPM instead of the one it's compared with (e.g. when all metrics show). */
		bpmColor?: string;
		/** Show a tile's lines only on hover (see SongTile). */
		linesOnHover?: boolean;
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

	// One scale per metric over the shown songs, so the lines can be compared between tiles.
	// The usual pace shares the pace scale, so it counts towards it too (else it gets cut off).
	// The song's BPM is drawn on the scale of what it's compared with (cadence or heart rate),
	// so both can be read against each other; the beat lines count towards that scale too.
	const timelineRanges = $derived.by(() => {
		const timelines = visibleSongs.flatMap((song) => (song.timeline ? [song.timeline] : []));
		if (timelines.length === 0) return null;
		const valuesOf = (key: TimelineMetricKey) =>
			timelines.flatMap((timeline) =>
				key === 'pace'
					? [...timeline.pace, ...(timeline.comparedPace ?? []), ...(timeline.usualPace ?? [])]
					: timeline[key]
			);
		const beats = metrics.includes('bpm')
			? visibleSongs.flatMap((song) => beatTempo(song, beatOf) ?? [])
			: [];
		const ranges = Object.fromEntries(
			TIMELINE_METRIC_KEYS.map((key) => [
				key,
				getRange(
					key === beatOf ? [...valuesOf(key), ...beats] : valuesOf(key),
					rangeTrim[key] ?? RANGE_TRIM
				)
			])
		) as Record<TimelineMetricKey, MetricRange>;
		return { ...ranges, bpm: ranges[beatOf] };
	});

	// Shares (energy, valence, danceability) are on a fixed 0–1 scale; BPM spans all songs.
	const featureRanges: Record<AudioFeatureKey, MetricRange> = {
		bpm: songBpmRange,
		energy: { min: 0, max: 1 },
		valence: { min: 0, max: 1 },
		danceability: { min: 0, max: 1 }
	};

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
			<SongTile
				{song}
				{timelineRanges}
				{metricColors}
				metricKeys={metrics}
				{beatOf}
				{showUsualPace}
				{bpmColor}
				{linesOnHover}
				{...tileProps}
			/>
		{/if}
	{/snippet}
</TileGrid>
