<script>
	let { title, subtitles, color, tracks, activeRunId, trackOpacity = 0.14, hasImage = false } = $props();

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
		<div class="subtitles">
			<span>{subtitles[0]}</span>
			<span>{subtitles[1]}</span>
		</div>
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
		padding: 1.5rem 3rem;
		display: flex;
		flex-direction: row;
		justify-content: space-between;

		position: sticky;
		top: var(--header-current-height);
		z-index: 1;
	}

	.title-subtitle {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}

	.title {
		max-width: calc(var(--item-size) * 3);
	}

	.subtitles {
		display: grid;
		grid-template-columns: var(--item-size) var(--item-size);
		gap: var(--grid-gap);
		align-items: start;
	}

	.map {
		position: relative;
		flex: none;
		height: calc(var(--item-size) * 1.75);
		aspect-ratio: var(--map-aspect-ratio, 1);
		overflow: hidden;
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
