<script lang="ts">
	import type { SongPlay } from '#lib/runs.ts';
	import { songsById, type GenreCount, type SongItem } from '#lib/songs.ts';
	import { formatDuration, songPaceRange } from '#lib/runs.ts';
	import {
		formatEnergy,
		formatPace,
		formatPaceChange,
		getRange,
		type MetricRange
	} from '#lib/metrics.ts';
	import SongsListItem, { type SongsListEntry } from './SongsListItem.svelte';
	import SongDetails from './SongDetails.svelte';

	type SongMetric = 'plays' | 'pace' | 'paceVsUsual' | 'energy';

	let {
		run = null,
		genre = null,
		songs: songItems = null,
		title = '',
		subtitle = '',
		songMetric = 'plays',
		paceColor = undefined,
		paceScale = 'list',
		highlightColor = undefined
	}: {
		/** Run (or lap) whose songs are listed, in the order played, with their pace. */
		run?: { songs: SongPlay[]; startTime: string; duration?: number } | null;
		/** Genre whose songs are listed (most played or fastest first, see `songMetric`). */
		genre?: GenreCount | null;
		/** Any songs to list, in the given order, under `title` and `subtitle`. */
		songs?: SongItem[] | null;
		title?: string;
		subtitle?: string;
		/** What to show per song when listing a genre or `songs`. */
		songMetric?: SongMetric;
		/** Color of the pace bars: the page's pace color in the run tiles' metrics. */
		paceColor?: string;
		/**
		 * What the pace bars are scaled against: `list` (fastest song listed = full width,
		 * slowest = 1 %, to show the differences within a run) or `all` (the same for all songs of all runs).
		 */
		paceScale?: 'list' | 'all';
		/** Color of the run a song was opened from, in its details: the page's secondary color. */
		highlightColor?: string;
	} = $props();

	/** A row of the list with what's needed to open the song's details. */
	type Row = SongsListEntry & { songId: string; startTime: string | null };

	/** The song opened from this list, with the list it belongs to. */
	let opened = $state.raw<{ songId: string; startTime: string | null; from: unknown } | null>(null);
	/** The listed songs, run or genre: when it changes, the opened song closes. */
	const listed = $derived(songItems ?? genre ?? run);
	const openedSong = $derived(
		opened && opened.from === listed ? songsById.get(opened.songId) : undefined
	);

	const formatVsUsual = (value: { delta: number } | null) =>
		value ? `${formatPaceChange(value.delta)} min/km ggü. üblich` : 'kein Vergleich';

	const paceStat = (pace: number | null) =>
		pace === null
			? null
			: { value: formatPace(pace), unit: 'min/km', label: `Ø ${formatPace(pace)} min/km` };

	/** The number shown left of each song's cover. */
	const songStat = (song: SongItem): SongsListEntry['stat'] => {
		switch (songMetric) {
			case 'pace':
				return paceStat(song.summary.pace);
			case 'plays':
				return { value: `${song.playCount}×`, unit: 'gehört', label: `${song.playCount}× gehört` };
			case 'energy': {
				const energy = formatEnergy(song.summary.energy);
				return { value: energy, unit: 'Energie', label: `Energie ${energy}` };
			}
			case 'paceVsUsual':
				return song.paceVsUsual
					? {
							value: formatPaceChange(song.paceVsUsual.delta),
							unit: 'ggü. üblich',
							label: formatVsUsual(song.paceVsUsual)
						}
					: { value: '–', unit: 'ggü. üblich', label: 'kein Vergleich' };
		}
	};

	const fromSongItem = (song: SongItem): Row => ({
		key: song.id,
		songId: song.id,
		trackId: song.id,
		startTime: null,
		title: song.label,
		artist: song.artist,
		image: song.image,
		stat: songStat(song),
		pace: songMetric === 'pace' ? song.summary.pace : null,
		paceDelta: null
	});

	/** Songs of a run follow each other, so each shows its pace change from the one before. */
	const fromRunSong = (song: SongPlay, index: number, songs: SongPlay[]): Row => {
		const pace = song.run_avg_pace_min_km;
		const previousPace = songs[index - 1]?.run_avg_pace_min_km;
		return {
			key: `${song.track_id}-${index}`,
			songId: song.track_id,
			trackId: song.track_id,
			startTime: song.start_ts,
			title: song.track_name,
			artist: song.artist,
			image: song.cover_url,
			stat: paceStat(pace),
			pace,
			skipped: song.skipped,
			paceDelta:
				typeof pace === 'number' && typeof previousPace === 'number'
					? Math.round(pace * 60) - Math.round(previousPace * 60)
					: null
		};
	};

	const byPace = (songA: SongItem, songB: SongItem) =>
		(songA.summary.pace ?? Infinity) - (songB.summary.pace ?? Infinity);
	const byPaceVsUsual = (songA: SongItem, songB: SongItem) =>
		(songA.paceVsUsual?.delta ?? Infinity) - (songB.paceVsUsual?.delta ?? Infinity);
	/** Genre songs come most played first; by pace, fastest first (unknown last). */
	const genreOrder: Partial<Record<SongMetric, (songA: SongItem, songB: SongItem) => number>> = {
		pace: byPace,
		paceVsUsual: byPaceVsUsual
	};

	/** Which source is listed: `songs` first, then `genre`, then `run`. */
	const source = $derived(songItems ? 'songs' : genre ? 'genre' : run ? 'run' : null);

	const rows = $derived.by((): Row[] | null => {
		if (songItems) return songItems.map(fromSongItem);
		if (genre) {
			const order = genreOrder[songMetric];
			const ordered = order ? [...genre.songs].sort(order) : genre.songs;
			return ordered.map(fromSongItem);
		}
		return run?.songs.map(fromRunSong) ?? null;
	});

	const paceRange = $derived.by((): MetricRange => {
		if (paceScale === 'all') return songPaceRange;
		const paces = rows?.flatMap((row) => row.pace ?? []) ?? [];
		return paces.length > 0 ? getRange(paces) : songPaceRange;
	});

	const formatInBerlin = (value: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('de-DE', { ...options, timeZone: 'Europe/Berlin' }).format(
			new Date(value)
		);

	const heading = $derived.by(() => {
		if (source === 'songs') return { title, subtitle, ariaLabel: title };
		if (genre) {
			const songCount = genre.songs.length;
			const songs = `${songCount} ${songCount === 1 ? 'Song' : 'Songs'}`;
			return {
				title: genre.label,
				subtitle:
					songMetric === 'pace'
						? `Ø ${formatPace(genre.pace)} min/km · ${songs}`
						: songMetric === 'paceVsUsual'
							? `${formatVsUsual(genre.paceVsUsual)} · ${songs}`
							: `${songs} · ${genre.count} ${genre.count === 1 ? 'Wiedergabe' : 'Wiedergaben'}`,
				ariaLabel: `Songs im Genre ${genre.label}`
			};
		}
		const date = run ? formatInBerlin(run.startTime, { dateStyle: 'long' }) : 'Laufdatum';
		const time = run ? `${formatInBerlin(run.startTime, { timeStyle: 'short' })} Uhr` : 'Uhrzeit';
		return { title: date, subtitle: time, ariaLabel: `Songs vom Lauf (${date}, ${time})` };
	});
</script>

{#if openedSong}
	<SongDetails
		activeSong={openedSong}
		ariaLabel="Details des Songs"
		highlightStart={opened?.startTime}
		{highlightColor}
		onBack={() => (opened = null)}
	/>
{:else}
	<aside class="aside-right songs-aside" aria-label={heading.ariaLabel}>
		<div class="heading">
			<h2>
				<span class="heading-title">{heading.title}</span>
				<span class="heading-subtitle">{heading.subtitle}</span>
			</h2>
			{#if source === 'run' && run?.duration}
				<!-- Total run time, right of date and time. -->
				<p class="run-duration">
					<span class="duration-value">{formatDuration(run.duration)}</span>
					<span class="duration-label">Laufzeit</span>
				</p>
			{/if}
		</div>
		{#if rows}
			{#if rows.length > 0}
				<p class="preview-credit">Hörproben via Apple Music</p>
				<ul class="songs-list" style:--pace-color={paceColor}>
					{#each rows as song (song.key)}
						<SongsListItem
							{song}
							{paceRange}
							onSelect={() =>
								(opened = { songId: song.songId, startTime: song.startTime, from: listed })}
						/>
					{/each}
				</ul>
			{:else}
				<span class="material-symbols-outlined">music_off</span>
				<p class="songs-empty">Keine Songs erfasst.</p>
			{/if}
		{:else}
			<p class="songs-empty">Fahre über einen Lauf, um die Songs zu sehen.</p>
		{/if}
	</aside>
{/if}

<style>
	.songs-aside {
		height: 100vh;
		padding: 1rem;
		overflow-y: auto;
	}

	.heading {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}

	.heading h2 {
		margin: 0;
	}

	/* Value above its label, sized like date and time on the left. */
	.run-duration {
		display: grid;
		justify-items: end;
		margin: 0;
		font-size: 24px;
		line-height: 118%;
		text-align: right;
	}

	.duration-value {
		font-variant-numeric: tabular-nums;
	}

	.duration-label {
		font-size: 0.75em;
	}

	.heading-title,
	.heading-subtitle {
		display: block;
	}

	.heading-subtitle {
		font-size: 0.75em;
	}

	/* Pace column as wide as its content, cover, then title and artist (see SongsListItem). */
	.songs-list {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr) max-content;
		row-gap: 1rem;
		column-gap: 0.75rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.preview-credit {
		margin: 0 0 0.75rem;
		font-size: 0.75rem;
	}

	.songs-empty {
		margin: 0;
		font-size: 0.8rem;
	}
</style>
