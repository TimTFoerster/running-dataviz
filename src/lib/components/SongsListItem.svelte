<script lang="ts" module>
	/** What one row of the songs list shows. */
	export interface SongsListEntry {
		/** Unique within the list. */
		key: string;
		title: string;
		artist: string;
		image: string | null;
		/** The number left of the cover, e.g. { value: '5:34', unit: 'min/km' } or { value: '3×', unit: 'gehört' }. */
		stat: { value: string; unit: string; label: string } | null;
		/** Pace change from the previous song of a run, in s/km (negative = faster); shown above `stat`. */
		paceDelta: number | null;
	}
</script>

<script lang="ts">
	import { formatPaceChange, METRICS } from '#lib/metrics.ts';

	let { song }: { song: SongsListEntry } = $props();

	const delta = $derived(song.paceDelta);
	const isPace = $derived(song.stat?.unit === METRICS.pace.unit);
	const deltaLabel = $derived(
		delta === null
			? ''
			: `${delta < 0 ? 'schneller' : delta > 0 ? 'langsamer' : 'gleich schnell'} als der Song davor (${formatPaceChange(delta)} min/km)`
	);
</script>

<li class="song">
	{#if song.image}
    <img class="song-art" src={song.image} alt="" loading="lazy" decoding="async" />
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
            {#if isPace}
                <span class="material-symbols-outlined pace-icon" aria-hidden="true">{METRICS.pace.icon}</span>
            {/if}
            <span class="stat-value" aria-label={song.stat.label}>{song.stat.value}</span>
            <span class="stat-unit" aria-hidden="true">{song.stat.unit}</span>
        {/if}
    </span>
</li>

<style>
	/* Columns come from the list (subgrid), so the pace column fits its widest entry in every row. */
	.song {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		align-items: center;
	}

	/* Delta, value and unit stacked, right-aligned; the pace icon sits left of the value. */
	.song-stat {
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 0.5rem;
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

	.pace-icon {
		grid-column: 1;
		font-size: 1.25rem;
		font-variation-settings: 'FILL' 1;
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
