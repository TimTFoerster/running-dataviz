<script lang="ts">
	import type { SongItem } from '#lib/songs.ts';
	import { METRICS, formatEnergy, formatPace, type AudioFeatureKey } from '#lib/metrics.ts';
	import { hasPreview } from '#lib/preview.svelte.ts';
	import PreviewCover from './PreviewCover.svelte';

	let {
		activeSong,
		emptyTitle = 'Pace und Musik',
		emptyMessage = 'Bewege die Maus über einen Song, um seine Werte zu sehen.',
		ariaLabel = 'Song-Details',
		onBack,
		highlightStart = null,
		highlightColor = 'var(--green)'
	}: {
		activeSong: SongItem | undefined;
		emptyTitle?: string;
		emptyMessage?: string;
		ariaLabel?: string;
		/** Shows a "Zurück" button at the top (when opened from a songs list). */
		onBack?: () => void;
		/** Start time of the play the song was opened from: that run is highlighted. */
		highlightStart?: string | null;
		/** Text color of the highlighted run: the page's secondary color. */
		highlightColor?: string;
	} = $props();

	const FEATURE_KEYS: AudioFeatureKey[] = ['bpm', 'energy', 'valence', 'danceability'];

	const features = $derived.by(() => {
		if (!activeSong) return [];
		const { summary } = activeSong;
		return FEATURE_KEYS.flatMap((key) => {
			const value = summary[key];
			if (value === null) return [];
			return {
				key,
				label: METRICS[key].label,
				icon: METRICS[key].icon,
				iconUrl: METRICS[key].iconUrl,
				value: key === 'bpm' ? `${Math.round(value)} bpm` : formatEnergy(value)
			};
		});
	});

	const skippedCount = $derived(
		activeSong?.contexts.filter((context) => context.skipped).length ?? 0
	);

	const formatInBerlin = (value: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('de-DE', { ...options, timeZone: 'Europe/Berlin' }).format(
			new Date(value)
		);

	/** E.g. "27. Mai - 19:23 Uhr" (all runs are from the same year). */
	const formatDateTime = (value: string) =>
		`${formatInBerlin(value, { day: 'numeric', month: 'long' })} - ${formatInBerlin(value, { timeStyle: 'short' })} Uhr`;

	let backButton = $state<HTMLButtonElement>();
	// Opened from a list: move the focus into the details, so "Zurück" is the next step.
	$effect(() => {
		backButton?.focus();
	});
</script>

<aside class="aside-right song-details-aside" aria-label={ariaLabel}>
	{#if onBack}
		<button type="button" class="back" bind:this={backButton} onclick={onBack}>
			<span class="material-symbols-outlined back-icon" aria-hidden="true">arrow_back</span>
			<span class="back-label">Zurück</span>
		</button>
	{/if}
	{#if activeSong}
		{#if activeSong.image}
			<div class="cover">
				<PreviewCover
					trackId={activeSong.id}
					image={activeSong.image}
					title={activeSong.label}
					size="large"
					loading="eager"
				/>
			</div>
			{#if hasPreview(activeSong.id)}
				<p class="preview-credit">Hörprobe via Apple Music</p>
			{/if}
		{/if}
		<h2>{activeSong.label}</h2>
		<p class="artist">{activeSong.artist}</p>
		{#if activeSong.genre}
			<p class="genre">{activeSong.genre}</p>
		{/if}
		{#if features.length > 0}
			<dl class="features">
				{#each features as feature (feature.key)}
					<div class="feature">
						<dt>
							{#if feature.iconUrl}
								<span
									class="feature-icon image-icon"
									style:--icon-url={`url("${feature.iconUrl}")`}
									aria-hidden="true"
								></span>
							{:else}
								<span class="material-symbols-outlined feature-icon" aria-hidden="true">
									{feature.icon}
								</span>
							{/if}
							<span class="visually-hidden">{feature.label}</span>
						</dt>
						<dd>{feature.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}

		<p class="play-count">
			{activeSong.playCount}
			{activeSong.playCount === 1 ? 'Wiedergabe' : 'Wiedergaben'}{#if skippedCount > 0}, {skippedCount}×
				übersprungen{/if}
		</p>
		<h3 class="contexts-heading">Gehört bei</h3>
		<ul class="contexts" style:--highlight-color={highlightColor}>
			{#each activeSong.contexts as context, index (`${context.startTime}-${index}`)}
				{@const current = context.startTime === highlightStart}
				<li class:current aria-current={current ? 'true' : undefined}>
					<span class="context-place">
						<span>{context.activity}</span>
						<span>{formatDateTime(context.startTime)}</span>
					</span>
					<span class="context-pace">
						{#if context.skipped}
							<span
								class="material-symbols-outlined skip-icon"
								title="Übersprungen"
								aria-label="Übersprungen"
							>
								fast_forward
							</span>
						{/if}
						<span class="pace-value">{formatPace(context.pace)}</span>
						<span class="pace-unit">min/km</span>
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<h2>{emptyTitle}</h2>
		<p class="empty">{emptyMessage}</p>
	{/if}
</aside>

<style>
	.song-details-aside {
		height: 100vh;
		padding: 1rem;
		overflow-y: auto;
	}

	/*
	 * Content no wider than the artworks (300px). The aside itself keeps the width of the
	 * songs list, so switching between list and details doesn't shift the page.
	 */
	.song-details-aside > :global(*) {
		max-width: 300px;
	}

	.back {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin: 0 0 1rem;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.9rem;
		cursor: pointer;
	}

	.back:hover .back-label {
		text-decoration: underline;
	}

	.back-icon {
		font-size: 1.1rem;
	}

	.cover {
		width: 100%;
		max-width: 300px;
		margin-bottom: 1rem;
	}

	/* Right below the cover, in place of its bottom margin. */
	.cover:has(+ .preview-credit) {
		margin-bottom: 0.25rem;
	}

	.preview-credit {
		margin: 0 0 1rem;
		font-size: 0.75rem;
	}

	h2 {
		margin-bottom: 0.25rem;
	}

	.artist,
	.genre,
	.empty {
		margin: 0;
		font-size: 0.9rem;
	}

	.genre {
		margin-top: 1rem;
	}

	.features {
		display: grid;
		grid-template-columns: repeat(2, max-content);
		column-gap: 2rem;
		row-gap: 0.5rem;
		margin: 1rem 0 0;
	}

	.feature {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.9rem;
	}

	.feature dt {
		display: flex;
	}

	.feature dd {
		margin: 0;
	}

	.feature-icon {
		font-size: 1.25rem;
		font-variation-settings: 'FILL' 1;
	}

	/* An image icon, colored like the text. */
	.image-icon {
		width: 1.25rem;
		height: 1.25rem;
		background: currentColor;
		mask: var(--icon-url) center / contain no-repeat;
	}

	.play-count {
		margin: 3rem 0 0.25rem;
		font-size: 0.9rem;
	}

	.contexts-heading {
		margin: 0 0 1rem;
		font-size: 24px;
	}

	.contexts {
		display: grid;
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.9rem;
	}

	.contexts li {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
	}

	/* The run the song was opened from. */
	.contexts li.current {
		color: var(--highlight-color);
	}

	.context-place {
		display: grid;
		gap: 0.4rem;
	}

	/* Value above its unit, right-aligned; a skip icon sits left of the value. */
	.context-pace {
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 0.4rem;
		align-items: center;
		justify-items: end;
		line-height: 1.15;
	}

	.pace-value,
	.pace-unit {
		grid-column: 2;
	}

	.pace-value {
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
	}

	.pace-unit {
		font-size: 0.75rem;
	}

	.skip-icon {
		grid-column: 1;
		font-size: 1.25rem;
		font-variation-settings: 'FILL' 1;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
