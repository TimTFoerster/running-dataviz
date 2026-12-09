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
		start_ts: string;
	}

	interface RunSongPlay extends SongPlay {
		run_id: string;
		previousSongAvgPace: number | null;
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
		comparisonCount: number;
		runCount: number;
		artist: string;
		genre: string;
		contexts: SongContext[];
		avgPreviousPace: number | null;
		avgPaceDelta: number | null;
		analysis: {
			run_id: string;
			summary: SongSummary;
		};
	}

	const colors = PAGE_COLORS.insights;
	const maxRealisticPaceImprovementSecKm = 70;
	const maxAveragePaceMinKm = 6.5;
	const subtitles = [
		'Songs, bei denen sich die Pace während der Wiedergabe verbessert hat.',
		'Ø-Pace unter 6:30 min/km; Pace-Verbesserung bis 1:10 min/km.'
	];
	const songsById = new Map<
		string,
		{ firstPlay: RunSongPlay; plays: RunSongPlay[]; runIds: Set<string> }
	>();

	for (const run of runsAnalysis) {
		const seenInRun = new Set<string>();
		const isHalfMarathon = run.run_id === '456577483505';
		const songsInRun = run.songs_played as SongPlay[];

		for (const [index, song] of songsInRun.entries()) {
			const previousSongAvgPace = songsInRun[index - 1]?.run_avg_pace_min_km ?? null;
			if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
			seenInRun.add(song.track_id);

			const playedSong = {
				...song,
				run_id: run.run_id,
				previousSongAvgPace
			};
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

	function average(plays: RunSongPlay[], select: (play: RunSongPlay) => number | null) {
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

	function getSongContexts(plays: RunSongPlay[]): SongContext[] {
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
		.map(([id, { firstPlay, plays, runIds }]) => {
			const completedPlays = plays.filter((play) => !play.skipped);
			const comparedPlays = completedPlays.filter(
				(play) =>
					typeof play.run_avg_pace_min_km === 'number' &&
					typeof play.previousSongAvgPace === 'number'
			);
			const avgPace = average(comparedPlays, (play) => play.run_avg_pace_min_km);
			const avgPreviousPace = average(comparedPlays, (play) => play.previousSongAvgPace);
			const avgPaceDelta =
				avgPace !== null && avgPreviousPace !== null
					? Math.round(avgPace * 60) - Math.round(avgPreviousPace * 60)
					: null;

			return {
				id,
				label: firstPlay.track_name,
				svg: '',
				image: firstPlay.cover_url,
				hasMusic: true,
				playCount: completedPlays.length,
				comparisonCount: comparedPlays.length,
				runCount: runIds.size,
				artist: firstPlay.artist,
				genre: formatGenre(firstPlay.genre, firstPlay.subgenre),
				contexts: getSongContexts(plays),
				avgPreviousPace,
				avgPaceDelta,
				analysis: {
					run_id: id,
					summary: {
						avg_pace_min_km: avgPace,
						distance_km: (average(plays, (play) => play.run_distance_m) ?? 0) / 1000,
						avg_heart_rate: average(plays, (play) => play.run_avg_heart_rate) ?? 0,
						avg_cadence_spm: average(plays, (play) => play.run_avg_cadence_spm) ?? 0,
						play_count: completedPlays.length
					}
				}
			};
		})
		.filter(
			(song) =>
				song.playCount > 0 &&
				song.comparisonCount > 0 &&
				song.avgPaceDelta !== null &&
				song.analysis.summary.avg_pace_min_km !== null &&
				song.analysis.summary.avg_pace_min_km < maxAveragePaceMinKm &&
				song.avgPaceDelta < 0 &&
				song.avgPaceDelta >= -maxRealisticPaceImprovementSecKm
		)
		.sort(
			(songA, songB) =>
				(songA.avgPaceDelta ?? 0) - (songB.avgPaceDelta ?? 0) ||
				songA.label.localeCompare(songB.label)
		)
		.slice(0, 12);

	function formatPaceDelta(deltaSecondsPerKm: number | null) {
		if (deltaSecondsPerKm === null) return '–';
		const totalSeconds = Math.round(Math.abs(deltaSecondsPerKm));
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = String(totalSeconds % 60).padStart(2, '0');
		return `-${minutes}:${seconds} min/km`;
	}

	function formatPace(paceMinPerKm: number | null) {
		if (paceMinPerKm === null) return '–';
		const totalSeconds = Math.round(paceMinPerKm * 60);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = String(totalSeconds % 60).padStart(2, '0');
		return `${minutes}:${seconds} min/km`;
	}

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
		title="Erkenntnisse"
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

<aside class="aside-right insights-aside" aria-label="Pace-Differenz des Songs">
	{#if activeSong}
		<h2>{activeSong.label}</h2>
		<p class="artist">{activeSong.artist}</p>
		{#if activeSong.genre}
			<p class="genre">{activeSong.genre}</p>
		{/if}
		<p class="pace-average">
			Ø Song-Pace: {formatPace(activeSong.analysis.summary.avg_pace_min_km)}
		</p>
		<p class="pace-average">
			Ø Pace vorheriger Songs: {formatPace(activeSong.avgPreviousPace)}
		</p>
		<p class="pace-delta">{formatPaceDelta(activeSong.avgPaceDelta)}</p>
		<p class="average-note">
			Vergleich aus {activeSong.comparisonCount}
			{activeSong.comparisonCount === 1 ? 'Wiedergabepaar' : 'Wiedergabepaaren'}.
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
		<h2>Pace und Musik</h2>
		<p class="average-note">Bewege die Maus über einen Song, um seine Werte zu sehen.</p>
	{/if}
</aside>

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}

	.insights-aside {
		height: 100vh;
        padding: 1rem;
        width: 38rem;
		overflow-y: auto;
	}

	.artist,
	.genre,
	.pace-average,
	.average-note,
	.pace-delta {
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

	.pace-delta {
		color: var(--dark-green);
	}

	.average-note {
		margin-top: 1rem;
	}
</style>
