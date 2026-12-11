<script lang="ts">
	import { hasPreview, preview, togglePreview } from '#lib/preview.svelte.ts';

	let {
		trackId,
		image,
		size = 'small',
		title = '',
		loading = 'lazy'
	}: {
		trackId: string;
		image: string;
		/** small: play button over the whole cover; large: round button at the bottom left. */
		size?: 'small' | 'large';
		/** Song title for the button's label. */
		title?: string;
		loading?: 'lazy' | 'eager';
	} = $props();

	const available = $derived(hasPreview(trackId));
	const active = $derived(preview.trackId === trackId);
	const playing = $derived(active && preview.playing);
</script>

<span class="preview-cover {size}" class:active class:playing>
	<img class="art" src={image} alt="" {loading} decoding="async" />
	{#if available}
		<button
			type="button"
			class="play"
			aria-label={`Hörprobe${title ? ` von ${title}` : ''} ${playing ? 'pausieren' : 'abspielen'}`}
			aria-pressed={playing}
			onclick={(event) => {
				event.stopPropagation();
				togglePreview(trackId);
			}}
		>
			<span class="material-symbols-outlined icon" aria-hidden="true">
				{playing ? 'pause' : 'play_arrow'}
			</span>
		</button>
		{#if active}
			<span class="progress" style:width={`${preview.progress * 100}%`} aria-hidden="true"></span>
		{/if}
	{/if}
</span>

<style>
	/* Above a list row's full-size select button, so the cover can be hovered and clicked. */
	.preview-cover {
		position: relative;
		z-index: 1;
		display: block;
		width: 100%;
		aspect-ratio: 1;
		overflow: hidden;
	}

	.art {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.play {
		position: absolute;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		color: var(--light);
		cursor: pointer;
		opacity: 0;
		transition: opacity 0.15s;
	}

	/* Stays visible while playing, so it's clear which song the music comes from. */
	.preview-cover:hover .play,
	.playing .play,
	.play:focus-visible {
		opacity: 1;
	}

	.play:focus-visible {
		outline: 2px dashed var(--light);
		outline-offset: -4px;
	}

	.icon {
		font-variation-settings: 'FILL' 1;
	}

	/* Small cover: the whole cover is the button, the icon centered on a dimmed cover. */
	.small .play {
		inset: 0;
		background: rgb(0 0 0 / 0.45);
	}

	.small .icon {
		font-size: 2rem;
	}

	/* Large cover: a round button at the bottom left. */
	.large .play {
		left: 0.75rem;
		bottom: 1rem;
		width: 3.5rem;
		height: 3.5rem;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.7);
	}

	.large .play:hover {
		background: var(--dark);
	}

	.large .icon {
		font-size: 2.25rem;
	}

	/* How much of the preview has played, along the bottom of the cover. */
	.progress {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 0.25rem;
		background: var(--green);
		pointer-events: none;
	}

	.large .progress {
		height: 0.4rem;
	}
</style>
