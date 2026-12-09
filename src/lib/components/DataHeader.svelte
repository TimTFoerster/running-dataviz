<script lang="ts">
	interface RunTrack {
		id: string;
		svg: string;
	}

	interface Props {
		title: string;
		subtitles: string[];
		color: string;
		tracks?: RunTrack[];
		activeRunId?: string | null;
		trackOpacity?: number;
		hasImage?: boolean;
	}

	let {
		title,
		subtitles,
		color,
		tracks = [],
		activeRunId = null,
		trackOpacity = 0.14,
		hasImage = false
	}: Props = $props();

	const mapAspectRatio = $derived.by(() => {
		const viewBox = tracks[0]?.svg.match(/viewBox=["']([^"']+)["']/)?.[1];
		if (!viewBox) return 1;

		const [, , width, height] = viewBox
			.trim()
			.split(/[\s,]+/)
			.map(Number);
		return width > 0 && height > 0 ? width / height : 1;
	});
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

	.map-routes {
		position: absolute;
		inset: 0;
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
