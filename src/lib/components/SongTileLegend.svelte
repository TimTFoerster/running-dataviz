<script lang="ts">
	import { getMetricColors } from '#lib/metrics.ts';
	import type { BeatMetric } from '#lib/songs.ts';
	import { SONG_METRIC_KEYS, type SongMetricKey } from './SongTile.svelte';

	let {
		color,
		tileColor,
		metrics = SONG_METRIC_KEYS,
		beatOf = 'cadence',
		showUsualPace = true,
		bpmColor = undefined,
		title = 'Legende'
	}: {
		/** The grid's page color and tile color, so the colors match its SongsGrid. */
		color: string;
		tileColor: string;
		/** The metrics the SongsGrid shows. */
		metrics?: SongMetricKey[];
		/** What the SongsGrid compares the BPM with; the beat line takes its color. */
		beatOf?: BeatMetric;
		/** Whether the grid draws my usual pace (see SongTile); else only the pace line is listed. */
		showUsualPace?: boolean;
		/** Color of the song's BPM instead of the one it's compared with (e.g. when all metrics show). */
		bpmColor?: string;
		/** Read by screen readers only. */
		title?: string;
	} = $props();

	type LegendItem = { label: string; color: string; mark: 'line' | 'dashed' | 'area' };

	/** What each metric draws on a song tile (see SongTile). */
	const ITEMS: Record<SongMetricKey, (color: string) => LegendItem[]> = {
		pace: (color) => [
			{ label: 'Pace mit diesem Song', color, mark: 'line' },
			{ label: 'Durchschnittliche Pace an diesem Teil der Strecke', color, mark: 'dashed' },
			{ label: 'Schneller als sonst', color: 'var(--blue)', mark: 'area' },
			{ label: 'Langsamer als sonst', color: 'var(--orange)', mark: 'area' }
		],
		heartRate: (color) => [{ label: 'Puls mit diesem Song', color, mark: 'line' }],
		cadence: (color) => [{ label: 'Schritte pro Minute mit diesem Song', color, mark: 'line' }],
		bpm: (color) => [{ label: 'Takt des Songs', color, mark: 'dashed' }]
	};

	const items = $derived.by(() => {
		const colors = getMetricColors([color, tileColor]);
		return metrics.flatMap((key) => {
			const items = ITEMS[key](key === 'bpm' ? (bpmColor ?? colors[beatOf]) : colors[key]);
			return key === 'pace' && !showUsualPace ? items.slice(0, 1) : items;
		});
	});
</script>

<ul class="song-tile-legend" aria-label={title}>
	{#each items as item (item.label)}
		<li style:--mark-color={item.color}>
			<span class="mark {item.mark}" aria-hidden="true"></span>
			<span>{item.label}</span>
		</li>
	{/each}
</ul>

<style>
	.song-tile-legend {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.95rem;
	}

	li {
		display: grid;
		grid-template-columns: 2.5rem minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
	}

	.mark {
		height: 4px;
	}

	.line {
		background: var(--mark-color);
	}

	/* Same dash rhythm as the lines on the tiles. */
	.dashed {
		background: repeating-linear-gradient(
			to right,
			var(--mark-color) 0 0.6rem,
			transparent 0.6rem 1rem
		);
	}

	/* Same 50 % fill as on the tiles. */
	.area {
		height: 1rem;
		background: var(--mark-color);
		opacity: 0.5;
	}
</style>
