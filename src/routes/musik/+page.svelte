<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import DataGrid from '#lib/components/DataGrid.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
    import DataList from '#lib/components/DataList.svelte';

	interface SongPlay {
		track_id: string;
		track_name: string;
		artist: string;
		cover_url: string;
		genre: string | null;
		subgenre: string | null;
		skipped: boolean;
		run_avg_pace_min_km: number | null;
		run_distance_m: number;
		run_avg_heart_rate: number;
		run_avg_cadence_spm: number;
		run_id: string;
		start_ts: string;
	}

	interface SongContext {
		location: string;
		activity: string;
		startTime: string;
	}

	interface SongSummary {
		avg_pace_min_km: number | null;
		distance_km: number;
		avg_heart_rate: number;
		avg_cadence_spm: number;
		play_count: number;
	}

	interface SongTile {
		id: string;
		label: string;
		svg: string;
		image: string;
		hasMusic: boolean;
		playCount: number;
		runCount: number;
		artist: string;
		genre: string;
		contexts: SongContext[];
		analysis: {
			run_id: string;
			summary: SongSummary;
		};
	}

	const colors = PAGE_COLORS.musik;
	const subtitles = [
		'Musik, die während meiner Läufe gespielt wurde.',
		'Die Werte zeigen den Durchschnitt aller Wiedergaben pro Song.'
	];
	const songsById = new Map<
		string,
		{ firstPlay: SongPlay; plays: SongPlay[]; runIds: Set<string> }
	>();

	for (const run of runsAnalysis) {
		const seenInRun = new Set<string>();
		const isHalfMarathon = run.run_id === '456577483505';

		for (const song of run.songs_played as SongPlay[]) {
			if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
			seenInRun.add(song.track_id);

			const playedSong = { ...song, run_id: run.run_id };
			const songData = songsById.get(song.track_id) ?? {
				firstPlay: playedSong,
				plays: [],
				runIds: new Set<string>()
			};
			songData.plays.push(playedSong);
			if (!playedSong.skipped) {
				songData.runIds.add(run.run_id);
			}
			songsById.set(song.track_id, songData);
		}
	}

	function average(plays: SongPlay[], select: (play: SongPlay) => number | null) {
		const values = plays
			.map(select)
			.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
		return values.length > 0
			? values.reduce((total, value) => total + value, 0) / values.length
			: null;
	}

	function capitalizeWords(value: string) {
		return value.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
	}

	function formatGenre(genre: string | null, subgenre: string | null) {
		return [genre, subgenre]
			.filter((value): value is string => Boolean(value))
			.map(capitalizeWords)
			.join(' / ');
	}

	function getSongContexts(plays: SongPlay[]): SongContext[] {
		return plays
			.filter((play) => !play.skipped)
			.map((play) => {
				const isHalfMarathon = play.run_id === '456577483505';
				return {
					location: isHalfMarathon ? 'Englischer Garten' : 'Olympiapark',
					activity: isHalfMarathon ? 'Halbmarathon' : 'Training',
					startTime: play.start_ts
				};
			});
	}

	function formatDateTime(value: string) {
		const date = new Intl.DateTimeFormat('de-DE', {
			dateStyle: 'long',
			timeZone: 'Europe/Berlin'
		}).format(new Date(value));
		const time = new Intl.DateTimeFormat('de-DE', {
			timeStyle: 'short',
			timeZone: 'Europe/Berlin'
		}).format(new Date(value));
		return `${date} · ${time} Uhr`;
	}

	const songTiles: SongTile[] = [...songsById.entries()]
		.filter(([, { plays }]) => plays.some((play) => !play.skipped))
		.map(([id, { firstPlay, plays, runIds }]) => ({
			id,
			label: firstPlay.track_name,
			svg: '',
			image: firstPlay.cover_url,
			hasMusic: true,
			playCount: plays.filter((play) => !play.skipped).length,
			runCount: runIds.size,
			artist: firstPlay.artist,
			genre: formatGenre(firstPlay.genre, firstPlay.subgenre),
			contexts: getSongContexts(plays),
			analysis: {
				run_id: id,
				summary: {
					avg_pace_min_km: average(plays, (play) => play.run_avg_pace_min_km),
					distance_km: (average(plays, (play) => play.run_distance_m) ?? 0) / 1000,
					avg_heart_rate: average(plays, (play) => play.run_avg_heart_rate) ?? 0,
					avg_cadence_spm: average(plays, (play) => play.run_avg_cadence_spm) ?? 0,
					play_count: plays.filter((play) => !play.skipped).length
				}
			}
		}))
		.sort((songA, songB) => {
			const paceA = songA.analysis.summary.avg_pace_min_km;
			const paceB = songB.analysis.summary.avg_pace_min_km;
			if (paceA === null) return paceB === null ? songA.label.localeCompare(songB.label) : 1;
			if (paceB === null) return -1;
			return paceA - paceB || songA.label.localeCompare(songB.label);
		});

	let selectedSongId = $state<string | null>(null);
	let hoveredSongId = $state<string | null>(null);
	const activeSongId = $derived(hoveredSongId ?? selectedSongId);
	const activeSong = $derived(songTiles.find((song) => song.id === activeSongId));

	function toggleSelectedSong(songId: string) {
		selectedSongId = selectedSongId === songId ? null : songId;
	}
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader
		title="Musik"
		{subtitles}
		color={colors.primary}
	/>
    <DataList color={colors.primary}>
        <DataGrid
            runs={songTiles}
            selectedRunId={selectedSongId}
            onSelectRun={toggleSelectedSong}
            onHoverRun={(id) => (hoveredSongId = id)}
            color={colors.primary}
            tileColor={colors.secondary}
        />
    </DataList>
</main>

<aside class="aside-right music-aside" aria-label="Durchschnittswerte des Songs">
	{#if activeSong}
		<h2>{activeSong.label}</h2>
		<p class="artist">{activeSong.artist}</p>
		{#if activeSong.genre}
			<p class="genre">{activeSong.genre}</p>
		{/if}
		<p class="average-note">
			{activeSong.playCount}
			{activeSong.playCount === 1 ? 'Wiedergabe' : 'Wiedergaben'} in
			{activeSong.runCount}
			{activeSong.runCount === 1 ? 'Lauf' : 'Läufen'}.
		</p>
		<h3 class="contexts-heading">Gehört bei</h3>
		<ul class="song-contexts">
			{#each activeSong.contexts as context, index (`${context.startTime}-${index}`)}
				<li>
					<span>{context.location} · {context.activity}</span>
					<span>{formatDateTime(context.startTime)}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<h2>Musik beim Laufen</h2>
		<p class="average-note">
			Bewege die Maus über einen Song, um seine Durchschnittswerte zu sehen.
		</p>
	{/if}
</aside>

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}

	.music-aside {
		height: 100vh;
        padding: 1rem;
        width: 38rem;
		overflow-y: auto;
	}

	.artist,
	.genre,
	.average-note {
		margin: 0 0 0.5rem;
	}

	.contexts-heading {
		margin: 1.25rem 0 0.5rem;
		font-size: 1rem;
	}

	.song-contexts {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.8rem;
	}

	.song-contexts li,
	.song-contexts li span {
		display: block;
	}

	.song-contexts li span + span {
		margin-top: 0.15rem;
	}

	.genre,
	.average-note {
		font-size: 0.8rem;
	}

	.average-note {
		margin-top: 1rem;
	}
</style>
