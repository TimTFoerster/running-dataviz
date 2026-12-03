<script lang="ts">
	interface Song {
		track_id: string;
		track_name: string;
		artist: string;
	}

	let {
		songs,
		artworks,
		runStartTime
	}: {
		songs: Song[] | null;
		artworks: Map<string, string>;
		runStartTime: string | null;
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
						</span>
					</li>
				{/each}
			</ul>
		{:else}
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
