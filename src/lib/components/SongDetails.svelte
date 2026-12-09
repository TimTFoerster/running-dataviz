<script lang="ts">
	interface SongContext {
		location: string;
		activity: string;
		startTime: string;
	}

	interface SongDetailsData {
		label: string;
		artist: string;
		genre: string;
		analysis?: {
			summary?: {
				avg_pace_min_km?: number | null;
			};
		};
		avgPreviousPace?: number | null;
		avgPaceDelta?: number | null;
		comparisonCount?: number;
		playCount?: number;
		runCount?: number;
		contexts: SongContext[];
	}

	let {
		activeSong,
		showPace = true,
		showAverageNote = true,
		emptyTitle = 'Pace und Musik',
		emptyMessage = 'Bewege die Maus über einen Song, um seine Werte zu sehen.',
		ariaLabel = 'Song-Details',
		width = '38rem'
	}: {
		activeSong: SongDetailsData | undefined;
		showPace?: boolean;
		showAverageNote?: boolean;
		emptyTitle?: string;
		emptyMessage?: string;
		ariaLabel?: string;
		width?: string;
	} = $props();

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
</script>

<aside class="aside-right song-details-aside" aria-label={ariaLabel} style:--details-width={width}>
	{#if activeSong}
		<h2>{activeSong.label}</h2>
		<p class="artist">{activeSong.artist}</p>
		{#if activeSong.genre}
			<p class="genre">{activeSong.genre}</p>
		{/if}
		{#if showPace && activeSong.analysis?.summary?.avg_pace_min_km !== undefined}
			<p class="pace-average">
				Ø Song-Pace: {formatPace(activeSong.analysis.summary.avg_pace_min_km)}
			</p>
		{/if}
		{#if showPace && activeSong.avgPreviousPace !== undefined}
			<p class="pace-average">Ø Pace vorheriger Songs: {formatPace(activeSong.avgPreviousPace)}</p>
		{/if}
		{#if showPace && activeSong.avgPaceDelta !== undefined}
			<p class="pace-delta">{formatPaceDelta(activeSong.avgPaceDelta)}</p>
		{/if}
		{#if showAverageNote && activeSong.comparisonCount !== undefined}
			<p class="average-note">
				Vergleich aus {activeSong.comparisonCount}
				{activeSong.comparisonCount === 1 ? 'Wiedergabepaar' : 'Wiedergabepaaren'}.
			</p>
		{:else if showAverageNote && activeSong.playCount !== undefined && activeSong.runCount !== undefined}
			<p class="average-note">
				{activeSong.playCount}
				{activeSong.playCount === 1 ? 'Wiedergabe' : 'Wiedergaben'} in
				{activeSong.runCount}
				{activeSong.runCount === 1 ? 'Lauf' : 'Läufen'}.
			</p>
		{/if}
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
		<h2>{emptyTitle}</h2>
		<p class="average-note">{emptyMessage}</p>
	{/if}
</aside>

<style>
	.song-details-aside {
		height: 100vh;
		padding: 1rem;
		width: var(--details-width);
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
