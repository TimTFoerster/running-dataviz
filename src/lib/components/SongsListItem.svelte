<script lang="ts" module>
	/** What one row of the songs list shows. */
	export interface SongsListEntry {
		/** Unique within the list. */
		key: string;
		/** Spotify track id: its iTunes preview plays from the cover. */
		trackId: string;
		title: string;
		artist: string;
		image: string | null;
		/** The number left of the cover, e.g. { value: '5:34', unit: 'min/km' } or { value: '3×', unit: 'gehört' }. */
		stat: { value: string; unit: string; label: string } | null;
		/** Pace (min/km) drawn as a bar under the row, the longer the faster; null for no bar. */
		pace: number | null;
		/** Pace change from the previous song of a run, in s/km (negative = faster); shown above `stat`. */
		paceDelta: number | null;
		/** Skipped during the run: marked with an icon left of `stat`. */
		skipped?: boolean;
	}
</script>

<script lang="ts">
	import { formatPaceChange, metricScale, type MetricRange } from '#lib/metrics.ts';
	import PreviewCover from './PreviewCover.svelte';

	let {
		song,
		paceRange,
		onSelect
	}: {
		song: SongsListEntry;
		/** Pace at full width (min) and at 1 % (max), in min/km. */
		paceRange: MetricRange;
		/** Makes the whole row a button, e.g. to open the song's details. */
		onSelect?: () => void;
	} = $props();

	const paceBarWidth = $derived(metricScale(paceRange, [1, 100], true));

	const delta = $derived(song.paceDelta);
	const deltaLabel = $derived(
		delta === null
			? ''
			: `${delta < 0 ? 'schneller' : delta > 0 ? 'langsamer' : 'gleich schnell'} als der Song davor (${formatPaceChange(delta)} min/km)`
	);
</script>

<li class="song">
	{#if song.image}
		<span class="song-art">
			<PreviewCover trackId={song.trackId} image={song.image} title={song.title} />
		</span>
	{:else}
		<span class="song-art" aria-hidden="true"></span>
	{/if}
	<span class="song-details">
		<span class="song-title">{song.title}</span>
		<span class="song-artist">{song.artist}</span>
	</span>
	<span class="song-stat">
		{#if delta !== null}
			<span
				class="pace-delta"
				class:pace-improved={delta < 0}
				class:pace-worsened={delta > 0}
				aria-label={deltaLabel}
			>
				{formatPaceChange(delta)}
			</span>
		{/if}
		{#if song.stat}
			{#if song.skipped}
				<span
					class="material-symbols-outlined skip-icon"
					title="Übersprungen"
					aria-label="Übersprungen"
				>
					fast_forward
				</span>
			{/if}
			<span class="stat-value" aria-label={song.stat.label}>{song.stat.value}</span>
			<span class="stat-unit" aria-hidden="true">{song.stat.unit}</span>
		{/if}
	</span>
	{#if song.pace !== null}
		<span class="pace-bar" style:width={`${paceBarWidth(song.pace)}%`} aria-hidden="true"></span>
	{/if}
	{#if onSelect}
		<!-- Covers the whole row, so the layout stays the list's subgrid. -->
		<button
			type="button"
			class="select"
			aria-label={`Details zu ${song.title} von ${song.artist}`}
			onclick={onSelect}
		></button>
	{/if}
</li>

<style>
	/* Columns come from the list (subgrid), so the pace column fits its widest entry in every row. */
	.song {
		position: relative;
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		align-items: center;
	}

	.select {
		position: absolute;
		inset: -0.25rem;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.select:hover {
		background: color-mix(in srgb, currentColor 6%, transparent);
	}

	.select:focus-visible {
		outline: 2px dashed currentColor;
	}

	/* Delta, value and unit stacked, right-aligned; a skip icon sits left of the value. */
	.song-stat {
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 0.4rem;
		align-items: center;
		justify-items: end;
		line-height: 1.15;
		text-align: right;
	}

	.pace-delta,
	.stat-value,
	.stat-unit {
		grid-column: 2;
	}

	.skip-icon {
		grid-column: 1;
		font-size: 1.25rem;
		font-variation-settings: 'FILL' 1;
	}

	/* Pace as a bar along the bottom of the row. */
	.pace-bar {
		grid-column: 1 / -1;
		justify-self: start;
		height: 0.35rem;
		background-color: var(--pace-color, var(--green));
	}

	.pace-delta {
		font-size: 0.8rem;
	}

	.pace-improved {
		color: var(--green);
	}

	.pace-worsened {
		color: var(--orange);
	}

	.stat-value {
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
	}

	.stat-unit {
		font-size: 0.8rem;
	}

	.song-art {
		display: block;
		aspect-ratio: 1;
		width: 100%;
		background-color: #d9d9d9;
		object-fit: cover;
	}

	.song-details {
		display: grid;
		gap: 0.25rem;
		min-width: 0;
		font-size: 1rem;
		line-height: 1.2;
	}

	.song-title,
	.song-artist {
		overflow-wrap: anywhere;
	}
</style>
