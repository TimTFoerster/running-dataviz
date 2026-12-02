<script lang="ts">
	interface RunData {
		id: string;
		svg: string;
		distanceKm?: number;
		duration?: string;
		pace?: string;
	}

	let { run }: { run: RunData } = $props();
</script>

<article class="run-tile">
	<div class="track">
		{@html run.svg}
	</div>

	<div class="overlay">
		<span>{run.id}</span>
		{#if run.distanceKm}
			<span>{run.distanceKm} km</span>
		{/if}
	</div>
</article>

<style>
	.run-tile {
		position: relative;
		aspect-ratio: 1 / 1;
		background-color: var(--green);
		overflow: hidden;
		cursor: pointer;
	}

	.track {
		width: 100%;
		height: 100%;
	}

	.track :global(.route-svg) {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--light);
	}

	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 0.75rem;
		background: rgba(0, 0, 0, 0.55);
		color: var(--light);
		opacity: 0;
		transition: opacity 0.15s ease;
		pointer-events: none;
	}

	.run-tile:hover .overlay,
	.run-tile:focus-within .overlay {
		opacity: 1;
	}
</style>