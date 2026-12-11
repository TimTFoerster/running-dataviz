<script lang="ts" module>
	import type { MetricKey } from '#lib/metrics.ts';

	export type SongMetricKey = Extract<MetricKey, 'pace' | 'heartRate' | 'cadence' | 'bpm'>;
	export const SONG_METRIC_KEYS: SongMetricKey[] = ['pace', 'heartRate', 'cadence', 'bpm'];
</script>

<script lang="ts">
	import { area, curveCatmullRom, line } from 'd3';
	import { beatTempo, type BeatMetric, type SongItem } from '#lib/songs.ts';
	import type { TileProps } from './TileGrid.svelte';
	import {
		METRICS,
		formatPace,
		getHoveredMetric,
		metricScale,
		type MetricColors,
		type MetricRange
	} from '#lib/metrics.ts';

	/** Vertical band (in % of the tile) the lines are drawn in. */
	const LINE_TOP = 15;
	const LINE_BOTTOM = 85;
	const DASHED: Record<SongMetricKey, string | undefined> = {
		pace: undefined,
		heartRate: undefined,
		cadence: undefined,
		bpm: '10 6'
	};

	let {
		song,
		timelineRanges,
		metricColors,
		metricKeys = SONG_METRIC_KEYS,
		beatOf = 'cadence',
		showUsualPace = true,
		bpmColor = undefined,
		linesOnHover = false,
		selected,
		previewMetric = null,
		onSelect,
		onHover,
		onHoverMetric
	}: TileProps & {
		song: SongItem;
		/** Shared scale per metric, so lines are comparable across tiles. */
		timelineRanges: Record<SongMetricKey, MetricRange> | null;
		metricColors: MetricColors;
		/** Metrics to draw and list, in this order. */
		metricKeys?: SongMetricKey[];
		/** What the BPM line is compared with: its scale (via timelineRanges) and color. */
		beatOf?: BeatMetric;
		/** Draw my usual pace as a dashed line, with the gap to it (off: pace alone). */
		showUsualPace?: boolean;
		/** Color of the song's BPM instead of the one it's compared with (e.g. when all metrics show). */
		bpmColor?: string;
		/** Show the lines only on hover, focus or selection (else just the cover). */
		linesOnHover?: boolean;
	} = $props();

	/** Unique per tile, for the clip paths of the pace gap. */
	const uid = $props.id();

	let ownMetric = $state<MetricKey | null>(null);
	const focusedMetric = $derived(previewMetric ?? ownMetric);

	/** Smooth path through a series, spread evenly across the tile (viewBox 0–100). */
	function seriesPath(series: number[], y: (value: number) => number) {
		return line<number>()
			.x((_, index) => (index / (series.length - 1)) * 100)
			.y(y)
			.curve(curveCatmullRom)(series);
	}

	/**
	 * Area between my pace and my usual pace, plus the regions above and below the usual pace
	 * (higher = faster), used to clip it into a faster and a slower part.
	 */
	function gapPaths(series: number[], usual: number[], y: (value: number) => number) {
		const points = series
			.map((value, index) => ({
				x: (index / (series.length - 1)) * 100,
				value,
				usual: usual[index]
			}))
			.filter((point) => Number.isFinite(point.value) && Number.isFinite(point.usual));
		if (points.length < 2) return null;
		const usualEdge = (edge: number) =>
			area<(typeof points)[number]>()
				.x((point) => point.x)
				.y0(edge)
				.y1((point) => y(point.usual))
				.curve(curveCatmullRom)(points);
		return {
			gap: area<(typeof points)[number]>()
				.x((point) => point.x)
				.y0((point) => y(point.usual))
				.y1((point) => y(point.value))
				.curve(curveCatmullRom)(points),
			faster: usualEdge(-10),
			slower: usualEdge(110)
		};
	}

	const metrics = $derived.by(() => {
		const { pace, heartRate, cadence, bpm } = song.summary;
		// The beat line sits at the song's tempo in steps or heart beats (half or double the BPM
		// if closer to my cadence or heart rate).
		const stepTempo = beatTempo(song, beatOf);
		const tempoFactor =
			bpm === null || stepTempo === null || stepTempo === bpm ? '' : stepTempo > bpm ? '×2' : '÷2';
		const formattedPace = formatPace(pace);
		const values: Record<SongMetricKey, { display: string; accessible: string }> = {
			pace: {
				display: formattedPace,
				accessible: pace === null ? 'nicht verfügbar' : `${formattedPace} min/km`
			},
			heartRate: {
				display: `${Math.round(heartRate)}`,
				accessible: `${Math.round(heartRate)} bpm`
			},
			cadence: {
				display: `${Math.round(cadence)}`,
				accessible: `${Math.round(cadence)} Schritte pro Minute`
			},
			bpm: {
				display: bpm === null ? '–' : `${Math.round(bpm)}${tempoFactor}`,
				accessible:
					bpm === null
						? 'nicht verfügbar'
						: `${Math.round(bpm)} BPM${
								tempoFactor
									? `, ${beatOf === 'cadence' ? 'als Schritte' : 'mit dem Puls verglichen'} ${tempoFactor}`
									: ''
							}`
			}
		};

		return metricKeys.map((key) => {
			// BPM is a single value per song: draw it as a flat line.
			const series =
				key === 'bpm'
					? stepTempo === null
						? undefined
						: [stepTempo, stepTempo]
					: key === 'pace' &&
						  showUsualPace &&
						  song.timeline?.usualPace &&
						  song.timeline.comparedPace
						? // Compared with my usual pace: drawn from the same plays as the comparison.
							song.timeline.comparedPace
						: song.timeline?.[key];
			const range = timelineRanges?.[key];
			const y = range && metricScale(range, [LINE_BOTTOM, LINE_TOP], METRICS[key].inverted);
			const path = series && y ? seriesPath(series, y) : null;
			// Pace also gets my usual pace at the same spots, as a dashed reference line.
			const usual = key === 'pace' && showUsualPace ? song.timeline?.usualPace : null;
			const referencePath = usual && y ? seriesPath(usual, y) : null;
			const gap = series && usual && y ? gapPaths(series, usual, y) : null;

			return {
				key,
				label: METRICS[key].label,
				icon: METRICS[key].icon,
				value: values[key].display,
				accessibleValue: values[key].accessible,
				// The beat takes the color of what it's compared with.
				color: key === 'bpm' ? (bpmColor ?? metricColors[beatOf]) : metricColors[key],
				dash: DASHED[key],
				path,
				referencePath,
				gap
			};
		});
	});

	const description = $derived(
		metrics.map((metric) => `${metric.label} ${metric.accessibleValue}`).join(', ')
	);

	function handlePointerMove(event: PointerEvent) {
		ownMetric = getHoveredMetric(event.target);
		onHoverMetric(ownMetric);
	}

	function handleLeave() {
		ownMetric = null;
		onHover(null);
	}
</script>

<button
	type="button"
	class="song-tile"
	class:selected
	class:metric-focus={focusedMetric !== null}
	class:metric-preview={previewMetric !== null}
	class:lines-on-hover={linesOnHover}
	aria-label={`${song.label} – ${song.artist}: Ø ${description}${selected ? ', ausgewählt' : ''}`}
	aria-pressed={selected}
	onclick={() => onSelect(song.id)}
	onpointerenter={() => onHover(song.id)}
	onpointermove={handlePointerMove}
	onpointerleave={handleLeave}
	onfocus={() => onHover(song.id)}
	onblur={() => onHover(null)}
>
	<img class="cover" src={song.image} alt="" loading="lazy" decoding="async" />

	<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
		{#each metrics as metric (metric.key)}
			{#if metric.path && metric.gap}
				<!-- Faster than usual (above the usual pace) vs. slower (below it). -->
				<g class="gap" class:focused={focusedMetric === metric.key}>
					<clipPath id="{uid}-faster"><path d={metric.gap.faster} /></clipPath>
					<clipPath id="{uid}-slower"><path d={metric.gap.slower} /></clipPath>
					<path class="gap-faster" d={metric.gap.gap} clip-path="url(#{uid}-faster)" />
					<path class="gap-slower" d={metric.gap.gap} clip-path="url(#{uid}-slower)" />
				</g>
			{/if}
			{#if metric.path}
				<g
					class="line"
					class:focused={focusedMetric === metric.key}
					data-metric-key={metric.key}
					style:--metric-color={metric.color}
				>
					<path class="hit-area" d={metric.path} vector-effect="non-scaling-stroke" />
					{#if metric.referencePath}
						<path
							class="stroke reference"
							d={metric.referencePath}
							stroke-dasharray="6 5"
							vector-effect="non-scaling-stroke"
						/>
					{/if}
					<path
						class="stroke"
						d={metric.path}
						stroke-dasharray={metric.dash}
						vector-effect="non-scaling-stroke"
					/>
				</g>
			{/if}
		{/each}
	</svg>

	<div
		class="legend"
		aria-hidden="true"
		style:--legend-columns={metrics.length === 4 ? 2 : Math.max(1, metrics.length)}
	>
		{#each metrics as metric (metric.key)}
			<span
				class="chip"
				class:focused={focusedMetric === metric.key}
				data-metric-key={metric.key}
				style:--metric-color={metric.color}
				title={`Ø ${metric.label}: ${metric.accessibleValue}`}
			>
				<span class="material-symbols-outlined">{metric.icon}</span>
				<span class="chip-value">{metric.value}</span>
			</span>
		{/each}
	</div>
</button>

<style>
	.song-tile {
		position: relative;
		aspect-ratio: 1 / 1;
		width: 100%;
		padding: 0;
		border: 0;
		background-color: var(--tile-color);
		overflow: hidden;
		cursor: pointer;
		font: inherit;
		color: var(--dark);
	}

	.song-tile.selected {
		outline: 3px solid var(--light);
		outline-offset: 0px;
		z-index: 1;
	}

	.cover {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* Darker artwork keeps the colored lines readable (--cover-brightness in app.css). */
		filter: brightness(var(--cover-brightness));
	}

	.lines {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.35));
	}

	.line {
		transition: opacity 0.2s ease;
	}

	/* Lines only on hover: the plain cover otherwise, at full brightness. */
	.lines,
	.cover {
		transition:
			opacity 0.2s ease,
			filter 0.2s ease;
	}

	.song-tile.lines-on-hover:not(:hover, :focus-visible, .selected, .metric-preview) .lines {
		opacity: 0;
	}

	.song-tile.lines-on-hover:not(:hover, :focus-visible, .selected, .metric-preview) .cover {
		filter: none;
	}

	.line path {
		fill: none;
		stroke-linecap: butt;
		stroke-linejoin: round;
	}

	.stroke {
		stroke: var(--metric-color);
		stroke-width: 5px;
	}

	/* Usual pace at the same spots: thinner, so the song's own pace stays in front. */
	.stroke.reference {
		stroke-width: 3px;
		opacity: 0.9;
	}

	.gap {
		pointer-events: none;
		transition: opacity 0.2s ease;
	}

	.gap path {
		fill-opacity: 0.5;
	}

	.gap-faster {
		fill: var(--blue);
	}

	.gap-slower {
		fill: var(--orange);
	}

	.hit-area {
		stroke: transparent;
		stroke-width: 16px;
	}

	.song-tile:hover .hit-area,
	.song-tile:focus-visible .hit-area,
	.song-tile.selected .hit-area {
		pointer-events: stroke;
	}

	.song-tile.metric-focus .line:not(.focused),
	.song-tile.metric-focus .gap:not(.focused) {
		opacity: 0.15;
	}

	.legend {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		display: grid;
		grid-template-columns: repeat(var(--legend-columns), minmax(0, 1fr));
		opacity: 0;
		transition: opacity 0.15s ease;
		pointer-events: none;
	}

	.song-tile:hover .legend,
	.song-tile:focus-visible .legend,
	.song-tile.selected .legend,
	.song-tile.metric-preview .legend {
		opacity: 1;
		transition-delay: 0s;
	}

	.song-tile:hover .legend,
	.song-tile:focus-visible .legend,
	.song-tile.selected .legend {
		pointer-events: auto;
	}

	.chip {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
		padding: 0.3rem 0.1rem;
		background: var(--metric-color);
		font-size: 0.9rem;
		line-height: 1;
		transition: opacity 0.2s ease;
	}

	.chip .material-symbols-outlined {
		font-size: 1rem;
		font-variation-settings: 'FILL' 1;
	}

	.chip-value {
		overflow-wrap: anywhere;
	}

	.song-tile.metric-preview .chip:not(.focused) {
		visibility: hidden;
	}

	.song-tile.metric-focus:not(.metric-preview) .chip:not(.focused) {
		opacity: 0.5;
	}

	@media (prefers-reduced-motion: reduce) {
		.line,
		.gap,
		.legend,
		.chip {
			transition: none;
		}
	}
</style>
