<script lang="ts">
	interface Song {
		track_id: string;
		track_name: string;
		artist: string;
		run_avg_pace_min_km?: number | null;
		pace_delta_sec_km?: number | null;
	}

	const formatPace = (paceMinPerKm: number) => {
		const totalSeconds = Math.round(paceMinPerKm * 60);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = String(totalSeconds % 60).padStart(2, '0');
		return `${minutes}:${seconds}`;
	};

	const formatPaceDelta = (deltaSecondsPerKm: number) => {
		const absoluteSeconds = Math.round(Math.abs(deltaSecondsPerKm));
		const minutes = Math.floor(absoluteSeconds / 60);
		const seconds = String(absoluteSeconds % 60).padStart(2, '0');
		const sign = deltaSecondsPerKm > 0 ? '+' : deltaSecondsPerKm < 0 ? '-' : '';
		return `${sign}${minutes}:${seconds} min/km`;
	};

	let {
		songs,
		artworks,
		runStartTime,
		firstSongId = null
	}: {
		songs: Song[] | null;
		artworks: Map<string, string>;
		runStartTime: string | null;
		firstSongId?: string | null;
	} = $props();

	const runDate = $derived(
		runStartTime
			? new Intl.DateTimeFormat('de-DE', {
					dateStyle: 'long',
					timeZone: 'Europe/Berlin'
				}).format(new Date(runStartTime))
			: 'Laufdatum'
	);
	const runTime = $derived(
		runStartTime
			? `${new Intl.DateTimeFormat('de-DE', {
					timeStyle: 'short',
					timeZone: 'Europe/Berlin'
				}).format(new Date(runStartTime))} Uhr`
			: 'Uhrzeit'
	);
	const headingLabel = $derived(`${runDate}, ${runTime}`);
</script>

<aside class="aside-right songs-aside" aria-label={`Songs vom Lauf (${headingLabel})`}>
	<h2>
		<span class="run-date">{runDate}</span>
		<span class="run-time">{runTime}</span>
	</h2>
	{#if songs}
		{#if songs.length > 0}
			<ul class="songs-list">
				{#each songs as song, index (`${song.track_id}-${index}`)}
					<li class="song">
						{#if artworks.get(song.track_id)}
							<img
								class="song-art"
								src={artworks.get(song.track_id)}
								alt=""
								loading="lazy"
								decoding="async"
							/>
						{:else}
							<span class="song-art" aria-hidden="true"></span>
						{/if}
						<span class="song-details">
							<span class="song-title">{song.track_name}</span>
							<span class="song-artist">{song.artist}</span>
							{#if typeof song.run_avg_pace_min_km === 'number'}
								<span class="song-pace">
									<span>Ø {formatPace(song.run_avg_pace_min_km)} min/km</span>
									{#if song.track_id !== firstSongId && typeof song.pace_delta_sec_km === 'number'}
										<span
											class="pace-delta"
											class:pace-improved={song.pace_delta_sec_km < 0}
											class:pace-worsened={song.pace_delta_sec_km > 0}
											aria-label={`Pace ${song.pace_delta_sec_km < 0 ? 'verbessert um' : song.pace_delta_sec_km > 0 ? 'verschlechtert um' : 'unverändert'}, ${formatPaceDelta(song.pace_delta_sec_km)}`}
										>
											<span class="material-symbols-outlined" aria-hidden="true">
												{song.pace_delta_sec_km < 0
													? 'arrow_downward'
													: song.pace_delta_sec_km > 0
														? 'arrow_upward'
														: 'remove'}
											</span>
											<span>{formatPaceDelta(song.pace_delta_sec_km)}</span>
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
		height: calc(100dvh - var(--header-current-height));
		min-height: 0;
		overflow-y: auto;
	}

	.songs-aside h2 {
		margin-bottom: 0.75rem;
	}

	.run-date,
	.run-time {
		display: block;
	}

	.run-time {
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

	.song-pace {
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
