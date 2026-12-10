<script lang="ts">
	import type { SongPlay } from '#lib/runs.ts';
	import type { GenreCount, SongItem } from '#lib/songs.ts';
	import { formatEnergy, formatPace, formatPaceChange } from '#lib/metrics.ts';

	type SongMetric = 'plays' | 'pace' | 'paceVsUsual' | 'energy';

	/** One row of the list, whatever it was built from. */
	interface ListSong {
		key: string;
		title: string;
		artist: string;
		image: string | null;
		/** Shown with the change from the previous row (runs) or alone. */
		pace: number | null;
		/** Shown instead of a pace, e.g. "3× gehört". */
		note: string | null;
	}

	let {
		run = null,
		genre = null,
		songs: songItems = null,
		title = '',
		subtitle = '',
		songMetric = 'plays'
	}: {
		/** Run (or lap) whose songs are listed, in the order played, with their pace. */
		run?: { songs: SongPlay[]; startTime: string } | null;
		/** Genre whose songs are listed (most played or fastest first, see `songMetric`). */
		genre?: GenreCount | null;
		/** Any songs to list, in the given order, under `title` and `subtitle`. */
		songs?: SongItem[] | null;
		title?: string;
		subtitle?: string;
		/** What to show per song when listing a genre or `songs`. */
		songMetric?: SongMetric;
	} = $props();

	const formatVsUsual = (value: { delta: number } | null) =>
		value ? `${formatPaceChange(value.delta)} min/km ggü. üblich` : 'kein Vergleich';

	const fromSongItem = (song: SongItem): ListSong => ({
		key: song.id,
		title: song.label,
		artist: song.artist,
		image: song.image,
		pace: songMetric === 'pace' ? song.summary.pace : null,
		note:
			songMetric === 'plays'
				? `${song.playCount}× gehört`
				: songMetric === 'energy'
					? `Energie ${formatEnergy(song.summary.energy)}`
					: songMetric === 'paceVsUsual'
						? formatVsUsual(song.paceVsUsual)
						: null
	});

	const fromRunSong = (song: SongPlay, index: number): ListSong => ({
		key: `${song.track_id}-${index}`,
		title: song.track_name,
		artist: song.artist,
		image: song.cover_url,
		pace: song.run_avg_pace_min_km,
		note: null
	});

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

	const rows = $derived.by((): ListSong[] | null => {
		if (songItems) return songItems.map(fromSongItem);
		if (genre) {
			const order = genreOrder[songMetric];
			const ordered = order ? [...genre.songs].sort(order) : genre.songs;
			return ordered.map(fromSongItem);
		}
		return run?.songs.map(fromRunSong) ?? null;
	});

	const formatPaceDelta = (deltaSecondsPerKm: number) => {
		const absoluteSeconds = Math.round(Math.abs(deltaSecondsPerKm));
		const minutes = Math.floor(absoluteSeconds / 60);
		const seconds = String(absoluteSeconds % 60).padStart(2, '0');
		const sign = deltaSecondsPerKm > 0 ? '+' : deltaSecondsPerKm < 0 ? '-' : '';
		return `${sign}${minutes}:${seconds} min/km`;
	};

	function getPaceDelta(song: ListSong, previousSong?: ListSong) {
		// Only songs of a run follow each other; elsewhere a delta means nothing.
		if (source !== 'run' || song.pace === null || typeof previousSong?.pace !== 'number')
			return null;
		return Math.round(song.pace * 60) - Math.round(previousSong.pace * 60);
	}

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

<aside class="aside-right songs-aside" aria-label={heading.ariaLabel}>
	<h2>
		<span class="heading-title">{heading.title}</span>
		<span class="heading-subtitle">{heading.subtitle}</span>
	</h2>
	{#if rows}
		{#if rows.length > 0}
			<ul class="songs-list">
				{#each rows as song, index (song.key)}
					{@const paceDeltaSecKm = getPaceDelta(song, rows[index - 1])}
					<li class="song">
						{#if song.image}
							<img class="song-art" src={song.image} alt="" loading="lazy" decoding="async" />
						{:else}
							<span class="song-art" aria-hidden="true"></span>
						{/if}
						<span class="song-details">
							<span class="song-title">{song.title}</span>
							<span class="song-artist">{song.artist}</span>
							{#if song.note !== null}
								<span class="song-meta">{song.note}</span>
							{:else if song.pace !== null}
								<span class="song-meta">
									<span>Ø {formatPace(song.pace)} min/km</span>
									{#if paceDeltaSecKm !== null}
										<span
											class="pace-delta"
											class:pace-improved={paceDeltaSecKm < 0}
											class:pace-worsened={paceDeltaSecKm > 0}
											aria-label={`Pace ${paceDeltaSecKm < 0 ? 'verbessert um' : paceDeltaSecKm > 0 ? 'verschlechtert um' : 'unverändert'}, ${formatPaceDelta(paceDeltaSecKm)}`}
										>
											<span class="material-symbols-outlined" aria-hidden="true">
												{paceDeltaSecKm < 0
													? 'arrow_downward'
													: paceDeltaSecKm > 0
														? 'arrow_upward'
														: 'remove'}
											</span>
											<span>{formatPaceDelta(paceDeltaSecKm)}</span>
										</span>
									{/if}
								</span>
							{/if}
						</span>
					</li>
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

<style>
	.songs-aside {
		height: 100vh;
		padding: 1rem;
		width: 35rem;
		overflow-y: auto;
	}

	.songs-aside h2 {
		margin-bottom: 0.75rem;
	}

	.heading-title,
	.heading-subtitle {
		display: block;
	}

	.heading-subtitle {
		font-size: 0.75em;
	}

	.songs-list {
		display: grid;
		gap: 0.75rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.song {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		gap: 0.5rem;
		align-items: center;
	}

	.song-art {
		display: block;
		aspect-ratio: 1;
		width: 3rem;
		background-color: #d9d9d9;
		object-fit: cover;
	}

	.song-details {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.song-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.1rem 0.4rem;
		font-size: 0.75rem;
	}

	.pace-delta {
		display: inline-flex;
		align-items: center;
		gap: 0.1rem;
	}

	.pace-improved {
		color: var(--dark-green);
	}

	.pace-worsened {
		color: #d32f2f;
	}

	.pace-delta .material-symbols-outlined {
		font-size: 1rem;
		font-variation-settings: 'FILL' 1;
	}

	.song-title,
	.song-artist {
		overflow-wrap: anywhere;
	}

	.song-artist,
	.songs-empty {
		font-size: 0.8rem;
	}

	.songs-empty {
		margin: 0;
	}
</style>
