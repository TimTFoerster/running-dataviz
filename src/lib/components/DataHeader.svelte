<script lang="ts">
	import type { RunTrack, TrackMap } from '#lib/runTracks.ts';

	interface Props {
		title: string;
		subtitles: string[];
		color: string;
		tracks?: RunTrack[];
		/** Map drawn behind the tracks, in the same coordinate system (track units). */
		map?: TrackMap;
		activeRunId?: string | null;
		trackOpacity?: number;
		hasImage?: boolean;
	}

	let {
		title,
		subtitles,
		color,
		tracks = [],
		map,
		activeRunId = null,
		trackOpacity = 0.14,
		hasImage = false
	}: Props = $props();

	/** The tracks' shared viewBox: the area shown. The map is placed in it too, so both align. */
	const viewBox = $derived.by(() => {
		const value = tracks[0]?.svg.match(/viewBox=["']([^"']+)["']/)?.[1];
		const numbers = value?.trim().split(/[\s,]+/).map(Number);
		return numbers?.length === 4 && numbers.every(Number.isFinite) ? numbers : null;
	});

	const mapAspectRatio = $derived(
		viewBox && viewBox[2] > 0 && viewBox[3] > 0 ? viewBox[2] / viewBox[3] : 1
	);
</script>

<div
	class="container"
	style:--bg-color={color}
	style:--map-aspect-ratio={mapAspectRatio}
	style:--track-opacity={trackOpacity}
>
	<div class="title-subtitle">
		<h1 class="title">{title}</h1>
        {#each subtitles as subtitle}
			<span>{subtitle}</span>
        {/each}
	</div>
    {#if hasImage}
        <div
            class="map"
            role="img"
            aria-label="Karte aller Läufe. Häufig gelaufene Strecken sind heller."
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
                <a class="map-credit" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
            {/if}
            <div class="map-routes" aria-hidden="true">
                {#each tracks as track (track.id)}
                    <div class="route-layer">
                        {@html track.svg}
                    </div>
                {/each}
                {#if activeRunId}
                    {#each tracks.filter((track) => track.id === activeRunId) as track (track.id)}
                        <div class="route-layer highlighted">
                            {@html track.svg}
                        </div>
                    {/each}
                {/if}
            </div>
        </div>
    {/if}
</div>

<style>
	.container {
		background-color: var(--bg-color);
		color: var(--light);
		padding: 1rem 2rem 1rem 3rem;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
        align-items: end;
        max-width: 24rem;
        text-align: right;
	}

	.title-subtitle {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
        gap: 1rem;
	}

	.map {
		position: relative;
		height: calc(var(--item-size) * 1.75);
		aspect-ratio: var(--map-aspect-ratio, 1);
	}

	.map-base,
	.map-routes {
		position: absolute;
		inset: 0;
	}

	.map-base {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* OpenStreetMap's licence asks for this credit wherever its map data is shown. */
	.map-credit {
		position: absolute;
		right: 0.25rem;
		bottom: 0.25rem;
		z-index: 2;
		font-size: 0.6rem;
		color: var(--dark);
		opacity: 0.6;
		text-decoration: none;
	}

	.route-layer {
		position: absolute;
		inset: 0;
		opacity: var(--track-opacity, 0.14);
		mix-blend-mode: screen;
		pointer-events: none;
	}

	.route-layer :global(.route-svg) {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--light);
	}

	.route-layer.highlighted {
		z-index: 1;
		opacity: 1;
		mix-blend-mode: normal;
	}

	.route-layer.highlighted :global(.route-svg) {
		color: var(--orange);
	}
</style>
