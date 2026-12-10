<script lang="ts">
	import type { RunTrack, TrackMap } from '#lib/runTracks.ts';
	import RunMap from './RunMap.svelte';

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
</script>

<div
	class="container"
	style:--bg-color={color}
>
	<div class="title-subtitle">
		<h1 class="title">{title}</h1>
        {#each subtitles as subtitle}
			<span>{subtitle}</span>
        {/each}
	</div>
    {#if hasImage}
        <div class="map">
            <RunMap {tracks} {map} {activeRunId} {trackOpacity} />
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
		height: calc(var(--item-size) * 1.75);
	}

	.map :global(.run-map) {
		width: auto;
		height: 100%;
	}
</style>
