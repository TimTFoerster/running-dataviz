<script lang="ts">
	import type { SongItem } from '#lib/songs.ts';
	import { formatEnergy, formatPace as formatPaceValue } from '#lib/metrics.ts';

	let {
		activeSong,
		showPace = true,
		showComparison = false,
		showAverageNote = true,
		emptyTitle = 'Pace und Musik',
		emptyMessage = 'Bewege die Maus über einen Song, um seine Werte zu sehen.',
		ariaLabel = 'Song-Details',
		width = '38rem'
	}: {
		activeSong: SongItem | undefined;
		showPace?: boolean;
		/** Show the pace compared to the songs played before (instead of the overall average). */
		showComparison?: boolean;
		showAverageNote?: boolean;
		emptyTitle?: string;
		emptyMessage?: string;
		ariaLabel?: string;
		width?: string;
	} = $props();

	/** Signed pace change, e.g. "-1:42 min/km" (faster) or "+0:30 min/km" (slower). */
	function formatSignedPaceChange(deltaSecondsPerKm: number) {
		const totalSeconds = Math.round(Math.abs(deltaSecondsPerKm));
		const sign = deltaSecondsPerKm < 0 ? '-' : deltaSecondsPerKm > 0 ? '+' : '±';
		return `${sign}${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')} min/km`;
	}

	function formatPaceDelta(deltaSecondsPerKm: number | null) {
		if (deltaSecondsPerKm === null) return '–';
		const totalSeconds = Math.round(Math.abs(deltaSecondsPerKm));
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = String(totalSeconds % 60).padStart(2, '0');
		return `-${minutes}:${seconds} min/km`;
	}

	const formatPace = (paceMinPerKm: number | null) =>
		paceMinPerKm === null ? '–' : `${formatPaceValue(paceMinPerKm)} min/km`;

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
		{#if showPace && showComparison}
			<p class="pace-average">Ø Song-Pace: {formatPace(activeSong.comparison.pace)}</p>
			<p class="pace-average">
				Ø Pace vorheriger Songs: {formatPace(activeSong.comparison.previousPace)}
			</p>
			<p class="pace-delta">{formatPaceDelta(activeSong.comparison.paceDelta)}</p>
		{:else if showPace}
			<p class="pace-average">Ø Song-Pace: {formatPace(activeSong.summary.pace)}</p>
		{/if}
		{#if activeSong.summary.energy !== null}
			<p class="pace-average">Energie: {formatEnergy(activeSong.summary.energy)}</p>
		{/if}
		{#if showPace && activeSong.paceChange}
			{@const { delta, count } = activeSong.paceChange}
			<p
				class="pace-average"
				title="Pace in den letzten 10 Sekunden gegenüber den ersten 10, jeweils verglichen mit meiner üblichen Pace an derselben Stelle"
			>
				{delta > 0 ? 'Verlangsamung' : 'Beschleunigung'}:
				<span class:pace-delta={delta < 0} class:pace-loss={delta > 0}>
					{formatSignedPaceChange(delta)}
				</span>
				<span class="average-note">({count} {count === 1 ? 'Wiedergabe' : 'Wiedergaben'})</span>
			</p>
		{/if}
		{#if showAverageNote && showComparison}
			<p class="average-note">
				Vergleich aus {activeSong.comparison.count}
				{activeSong.comparison.count === 1 ? 'Wiedergabepaar' : 'Wiedergabepaaren'}.
			</p>
		{:else if showAverageNote}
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

	.pace-loss {
		color: #d32f2f;
	}

	.average-note {
		margin-top: 1rem;
	}
</style>
