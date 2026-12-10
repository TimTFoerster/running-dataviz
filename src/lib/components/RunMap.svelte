<script lang="ts" module>
	/** A labelled spot on the map, in track units (the coordinate system of the route SVGs). */
	export interface MapAnnotation {
		label: string;
		x: number;
		y: number;
	}
</script>

<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { METERS_PER_TRACK_UNIT } from '#lib/runTracks.ts';
	import type { RunTrack, TrackMap, ViewBox } from '#lib/runTracks.ts';

	/**
	 * A label grows out of the spot it points to: revealed from the right (the line's end)
	 * towards the label on the left, and hidden the same way back.
	 */
	function growFromSpot(_node: Element, { duration = 300 }: { duration?: number } = {}) {
		return {
			duration: prefersReducedMotion.current ? 0 : duration,
			easing: cubicOut,
			css: (t: number) =>
				`clip-path: inset(0 0 0 ${(1 - t) * 100}%); opacity: ${Math.min(1, t * 2)};`
		};
	}

	let {
		tracks = [],
		map,
		view,
		annotations = [],
		activeRunId = null,
		trackColor = 'var(--light)',
		trackOpacity = 0.14,
		trackBlend = 'screen',
		trackStrokeWidth,
		highlightStrokeWidth,
		drawSpeed = 4,
		metersPerUnit = METERS_PER_TRACK_UNIT,
		annotationColor = 'var(--orange)',
		annotationStyle = 'box',
		highlightColor = 'var(--blue)',
		hideOthers = true,
		ariaLabel = 'Karte aller Läufe. Häufig gelaufene Strecken sind heller.'
	}: {
		/** Routes to stack; they share one viewBox (see runTracks.ts). */
		tracks?: RunTrack[];
		/** Map drawn behind the routes, in the same track units. */
		map?: TrackMap;
		/** Area to show, in track units; defaults to the routes' own viewBox. */
		view?: ViewBox;
		/** Labels with a pointer line to a spot on the map. */
		annotations?: MapAnnotation[];
		/** Route drawn on top in the highlight color. */
		activeRunId?: string | null;
		trackColor?: string;
		/** Opacity of each stacked route: where many overlap, the line gets stronger. */
		trackOpacity?: number;
		trackBlend?: 'screen' | 'normal' | 'multiply';
		/**
		 * Line width of the routes in track units (the route SVGs draw them 8 wide). Scales with
		 * the map; leave out to keep the routes' own width.
		 */
		trackStrokeWidth?: number;
		/** Line width of the highlighted (drawn) run, in track units; defaults to `trackStrokeWidth`. */
		highlightStrokeWidth?: number;
		/**
		 * How fast a highlighted run is drawn, in km of route per second: longer runs take
		 * longer. 4 draws a 5 km run in 1.25 s and a 13 km run in about 3.3 s.
		 */
		drawSpeed?: number;
		/** Real-world meters per track unit, to turn route length into km for `drawSpeed`. */
		metersPerUnit?: number;
		annotationColor?: string;
		/** 'box': label on a colored box with a thick line; 'plain': small text with a thin line. */
		annotationStyle?: 'box' | 'plain';
		/** Color of the highlighted (drawn) run. */
		highlightColor?: string;
		/** Hide the other routes while a run is highlighted; false keeps them visible. */
		hideOthers?: boolean;
		ariaLabel?: string;
	} = $props();

	const parseViewBox = (svg: string | undefined) => {
		const numbers = svg
			?.match(/viewBox=["']([^"']+)["']/)?.[1]
			.trim()
			.split(/[\s,]+/)
			.map(Number);
		return numbers?.length === 4 && numbers.every(Number.isFinite) ? (numbers as ViewBox) : null;
	};

	/** The area shown. Map, routes and annotations are all placed in it, so they stay aligned. */
	const viewBox = $derived(view ?? parseViewBox(tracks[0]?.svg));
	const aspectRatio = $derived(viewBox && viewBox[3] > 0 ? viewBox[2] / viewBox[3] : 1);

	/** Routes with the shown area as their viewBox. */
	/**
	 * A route's segments (`<line>`s, in running order) joined into one path, so it can be
	 * drawn progressively. A gap between segments starts a new subpath.
	 */
	/**
	 * The route as one SVG path, plus its length in track units. Reads both `<line>` segments
	 * (Olympiapark routes) and `<polyline>`s (half marathon laps).
	 */
	function routePath(svg: string) {
		let d = '';
		let length = 0;
		let last: [number, number] | null = null;
		const addSegment = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => {
			if (!last || last[0] !== x1 || last[1] !== y1) d += `M${x1},${y1}`;
			d += `L${x2},${y2}`;
			length += Math.hypot(x2 - x1, y2 - y1);
			last = [x2, y2];
		};
		for (const [, element, attributes] of svg.matchAll(/<(line|polyline)\b([^>]*)\/?>/g)) {
			if (element === 'line') {
				const coordinate = (name: string) =>
					Number(attributes.match(new RegExp(`\\b${name}=["']([^"']+)["']`))?.[1]);
				const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(coordinate);
				if ([x1, y1, x2, y2].every(Number.isFinite)) addSegment([x1, y1], [x2, y2]);
			} else {
				const points = (attributes.match(/\bpoints=["']([^"']+)["']/)?.[1] ?? '')
					.trim()
					.split(/\s+/)
					.map((pair) => pair.split(',').map(Number) as [number, number])
					.filter((point) => point.length === 2 && point.every(Number.isFinite));
				for (let index = 1; index < points.length; index++) {
					addSegment(points[index - 1], points[index]);
				}
			}
		}
		return d ? { d, length } : null;
	}

	/**
	 * The highlighted run as a one-item list: a keyed each block keeps each run's own path
	 * while it fades out, even after another run (or none) is highlighted.
	 */
	const activeLayers = $derived.by(() => {
		const track = activeRunId ? tracks.find(({ id }) => id === activeRunId) : undefined;
		const route = track ? routePath(track.svg) : null;
		if (!track || !route || !viewBox) return [];
		const km = (route.length * metersPerUnit) / 1000;
		return [
			{
				id: track.id,
				d: route.d,
				viewBox: viewBox.join(' '),
				duration: Math.round((km / drawSpeed) * 1000)
			}
		];
	});

	const shownTracks = $derived(
		view
			? tracks.map((track) => ({
					...track,
					svg: track.svg.replace(/viewBox=["'][^"']+["']/, `viewBox="${view.join(' ')}"`)
				}))
			: tracks
	);

	/** Annotations as shares of the shown area; ones outside it are left out. */
	const placedAnnotations = $derived(
		viewBox
			? annotations
					.map((annotation) => ({
						...annotation,
						left: ((annotation.x - viewBox[0]) / viewBox[2]) * 100,
						top: ((annotation.y - viewBox[1]) / viewBox[3]) * 100
					}))
					.filter(({ left, top }) => left >= 0 && left <= 100 && top >= 0 && top <= 100)
			: []
	);

	const fullLabel = $derived(
		placedAnnotations.length > 0
			? `${ariaLabel} Markiert: ${placedAnnotations.map(({ label }) => label).join(', ')}.`
			: ariaLabel
	);
</script>

<div
	class="run-map"
	class:has-active={!!activeRunId}
	class:hide-others={hideOthers}
	class:custom-stroke={trackStrokeWidth !== undefined}
	role="img"
	aria-label={fullLabel}
	style:--map-aspect-ratio={aspectRatio}
	style:--track-color={trackColor}
	style:--track-opacity={trackOpacity}
	style:--track-blend={trackBlend}
	style:--track-stroke-width={trackStrokeWidth}
	style:--annotation-color={annotationColor}
	style:--highlight-color={highlightColor}
>
	{#if map && viewBox}
		<svg class="map-base" viewBox={viewBox.join(' ')} aria-hidden="true">
			<image
				href={map.url}
				x={map.extent[0]}
				y={map.extent[1]}
				width={map.extent[2]}
				height={map.extent[3]}
				preserveAspectRatio="none"
			/>
		</svg>
	{/if}

	<div class="routes" aria-hidden="true">
		{#each shownTracks as track (track.id)}
			<div class="route-layer">
				{@html track.svg}
			</div>
		{/each}
		{#each activeLayers as layer (layer.id)}
			<!-- Drawn from start to finish, as if someone ran it now; fades out when left. -->
			<svg
				class="route-layer highlighted drawn-route"
				viewBox={layer.viewBox}
				style:--draw-duration="{layer.duration}ms"
				out:fade={{ duration: 250 }}
			>
				<path d={layer.d} pathLength="1" stroke-width={highlightStrokeWidth ?? trackStrokeWidth ?? 8} />
			</svg>
		{/each}
	</div>

	{#if placedAnnotations.length > 0}
		<div class="annotations" class:plain={annotationStyle === 'plain'} aria-hidden="true">
			{#each placedAnnotations as annotation (annotation.label)}
				<!-- Label at the left edge, its line runs to the spot. -->
				<div
					class="annotation"
					style:top="{annotation.top}%"
					style:width="calc({annotation.left}% + var(--annotation-gutter, 0px))"
					in:growFromSpot
					out:growFromSpot={{ duration: 200 }}
				>
					<span class="annotation-label">{annotation.label}</span>
					<span class="annotation-line"></span>
				</div>
			{/each}
		</div>
	{/if}

	{#if map}
		<!-- OpenStreetMap's licence asks for this credit wherever its map data is shown. -->
		<span class="map-credit">Map data from OpenStreetMap</span>
	{/if}
</div>

<style>
	.run-map {
		position: relative;
		width: 100%;
		aspect-ratio: var(--map-aspect-ratio, 1);
	}

	.map-base,
	.routes,
	.annotations {
		position: absolute;
		inset: 0;
	}

	/* Map and routes stay inside the frame; labels may reach out into --annotation-gutter. */
	.map-base,
	.routes {
		overflow: hidden;
	}

	.map-base {
		display: block;
		width: 100%;
		height: 100%;
		transition: filter 0.2s ease;
	}

	/* While a run is highlighted, the map steps back so the route stands out. */
	.run-map.has-active .map-base {
		filter: brightness(0.75);
	}

	.route-layer {
		position: absolute;
		inset: 0;
		opacity: var(--track-opacity);
		transition: opacity 0.2s ease;
		mix-blend-mode: var(--track-blend);
		pointer-events: none;
	}

	/* Overrides the width each route segment carries as an attribute. */
	/* The drawn run keeps its own width (highlightStrokeWidth). */
	.run-map.custom-stroke .route-layer:not(.drawn-route) :global(:is(line, polyline, path)) {
		stroke-width: var(--track-stroke-width);
	}

	.route-layer :global(.route-svg) {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--track-color);
	}

	/* While one run is highlighted, the other runs are hidden. */
	.run-map.has-active.hide-others .route-layer:not(.highlighted) {
		opacity: 0;
	}

	.route-layer.highlighted {
		z-index: 1;
		opacity: 1;
		mix-blend-mode: normal;
	}

	.drawn-route {
		display: block;
		width: 100%;
		height: 100%;
	}

	.drawn-route path {
		fill: none;
		stroke: var(--highlight-color);
		stroke-linecap: round;
		stroke-linejoin: round;
		/* pathLength="1": the whole route is one dash, pulled in from start to finish. */
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw-route var(--draw-duration) linear forwards;
	}

	@keyframes draw-route {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.drawn-route path {
			animation: none;
			stroke-dashoffset: 0;
		}
	}

	/* Labels stay on top of everything else, including a highlighted run. */
	.annotations {
		z-index: 3;
		pointer-events: none;
	}

	/* Labels start --annotation-gutter left of the map, so they can sit beside it. */
	.annotation {
		position: absolute;
		left: calc(-1 * var(--annotation-gutter, 0px));
		display: flex;
		align-items: center;
		padding-left: 1rem;
		transform: translateY(-50%);
	}

	.annotation-label {
		flex: none;
		padding: 0.25rem 0.5rem;
		background: var(--annotation-color);
		color: var(--light);
		font-size: 1rem;
		white-space: nowrap;
	}

	.annotation-line {
		flex: 1;
		min-width: 0;
		height: 3px;
		background: var(--annotation-color);
	}

	.plain .annotation {
		padding-left: 0;
		gap: 0.5rem;
	}

	.plain .annotation-label {
		padding: 0;
		background: none;
		color: var(--annotation-color);
		font-size: 1rem;
	}

	.plain .annotation-line {
		height: 1px;
	}

	.map-credit {
		position: absolute;
		right: 0.25rem;
		bottom: 0.25rem;
		z-index: 2;
		font-size: 0.6rem;
		color: var(--dark);
	}
</style>
