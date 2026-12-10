<script lang="ts" module>
	/** A labelled spot on the map, in track units (the coordinate system of the route SVGs). */
	export interface MapAnnotation {
		label: string;
		x: number;
		y: number;
	}
</script>

<script lang="ts">
	import type { RunTrack, TrackMap, ViewBox } from '#lib/runTracks.ts';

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
		annotationColor = 'var(--orange)',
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
		annotationColor?: string;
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
	class:custom-stroke={trackStrokeWidth !== undefined}
	role="img"
	aria-label={fullLabel}
	style:--map-aspect-ratio={aspectRatio}
	style:--track-color={trackColor}
	style:--track-opacity={trackOpacity}
	style:--track-blend={trackBlend}
	style:--track-stroke-width={trackStrokeWidth}
	style:--annotation-color={annotationColor}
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
		{#if activeRunId}
			{#each shownTracks.filter((track) => track.id === activeRunId) as track (track.id)}
				<div class="route-layer highlighted">
					{@html track.svg}
				</div>
			{/each}
		{/if}
	</div>

	{#if placedAnnotations.length > 0}
		<div class="annotations" aria-hidden="true">
			{#each placedAnnotations as annotation (annotation.label)}
				<!-- Label at the left edge, its line runs to the spot. -->
				<div class="annotation" style:top="{annotation.top}%" style:width="{annotation.left}%">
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
		overflow: hidden;
	}

	.map-base,
	.routes,
	.annotations {
		position: absolute;
		inset: 0;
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
	.run-map.custom-stroke .route-layer :global(:is(line, polyline, path)) {
		stroke-width: var(--track-stroke-width);
	}

	.route-layer :global(.route-svg) {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--track-color);
	}

	/* While one run is highlighted, the other runs are hidden. */
	.run-map.has-active .route-layer:not(.highlighted) {
		opacity: 0;
	}

	.route-layer.highlighted {
		z-index: 1;
		opacity: 1;
		mix-blend-mode: normal;
	}

	.route-layer.highlighted :global(.route-svg) {
		color: var(--blue);
	}

	/* Labels stay on top of everything else, including a highlighted run. */
	.annotations {
		z-index: 3;
		pointer-events: none;
	}

	.annotation {
		position: absolute;
		left: 0;
		display: flex;
		align-items: center;
		padding-left: 1rem;
		transform: translateY(-50%);
	}

	.annotation-label {
		flex: none;
		padding: 0.15rem 0.5rem;
		background: var(--annotation-color);
		color: var(--light);
		font-size: 0.95rem;
		white-space: nowrap;
	}

	.annotation-line {
		flex: 1;
		min-width: 0;
		height: 3px;
		background: var(--annotation-color);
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
