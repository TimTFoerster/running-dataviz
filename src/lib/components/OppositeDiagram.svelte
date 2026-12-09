<script lang="ts">
	import { extent, scaleLinear, scalePow } from 'd3';
	import { BASE_COLORS } from '#lib/constants.js';
	import { runsAnalysis } from '#lib/runs.ts';
	import { allSongs } from '#lib/songs.ts';
	import Legend from './Legend.svelte';
	import DiagramHeader from '#lib/components/DiagramHeader.svelte';

	const legendItems = [
		{ color: 'var(--green)', text: 'Erster Song', type: 'dot' },
		{ color: 'var(--orange)', text: 'Letzter Song', type: 'dot' },
		{ color: 'var(--blue)', text: 'Mittendrin', type: 'dot' }
	] as const;

	let {
		id = 'opposite-diagram',
		title = 'Song-Energie',
		description = 'Jeder Punkt steht für einen im Training gehörten Song.',
		songCount = $bindable(0),
		onHoverSong = () => {}
	}: {
		id?: string;
		title?: string;
		description?: string;
		songCount?: number;
		onHoverSong?: (songId: string | null) => void;
	} = $props();

	/** Songs that opened or closed a run (counting completed plays only). */
	const completedSongsPerRun = runsAnalysis.map((run) =>
		run.songs_played.filter((song) => !song.skipped)
	);
	const firstSongIds = new Set(
		completedSongsPerRun.flatMap((songs) => songs.at(0)?.track_id ?? [])
	);
	const lastSongIds = new Set(
		completedSongsPerRun.flatMap((songs) => songs.at(-1)?.track_id ?? [])
	);

	const playedSongs = allSongs.filter((song) => song.playCount > 0);
	songCount = playedSongs.length;

	/** One dot per song: average energy of the song against average pace while it played. */
	const songPoints = playedSongs.flatMap(({ id, label, artist, summary: { energy, pace } }) =>
		energy === null || pace === null
			? []
			: [
					{
						id,
						label,
						artist,
						energy,
						pace,
						color: firstSongIds.has(id)
							? BASE_COLORS[2]
							: lastSongIds.has(id)
								? BASE_COLORS[5]
								: BASE_COLORS[0]
					}
				]
	);

	const plot = { left: 60, right: 60, top: 42, bottom: 42, width: 700, height: 400 };
	const plotWidth = plot.width - plot.left - plot.right;
	const plotHeight = plot.height - plot.top - plot.bottom;
	/** Keeps dots off the edges of the plot area. */
	const pointInset = 14;

	// Faster runs to the right, more energetic songs to the top.
	const [fastestPace = 0, slowestPace = 1] = extent(songPoints, (song) => song.pace);
	const x = scaleLinear()
		.domain([slowestPace, fastestPace])
		.range([plot.left + pointInset, plot.left + plotWidth - pointInset]);
	const y = scalePow()
        .exponent(2)
		.domain([0, 1])
		.range([plot.top + plotHeight - pointInset, plot.top + pointInset]);
</script>

<article class="diagram" aria-labelledby={`${id}-title`}>
	<DiagramHeader
		title="Song-Energie vs. Pace"
		titleAside={`${songPoints.length} Songs`}
		description="Jeder Punkt steht für einen im Training gehörten Song."
	/>

	<Legend title="Gehört als:" {legendItems} />

	<figure>
		<svg
			viewBox={`0 0 ${plot.width} ${plot.height}`}
			role="img"
			aria-label="Songenergie im Verhältnis zur durchschnittlichen Laufpace beim Hören"
		>
			<defs>
				<marker
					id={`${id}-axis-arrow`}
					viewBox="0 0 10 10"
					refX="5"
					refY="5"
					markerWidth="7"
					markerHeight="7"
					orient="auto-start-reverse"
				>
					<path d="M 0 0 L 10 5 L 0 10 z" fill="var(--light)" />
				</marker>
			</defs>
			<line
				x1={plot.left}
				x2={plot.left + plotWidth}
				y1={plot.top + plotHeight / 2}
				y2={plot.top + plotHeight / 2}
				class="axis-line"
				marker-start={`url(#${id}-axis-arrow)`}
				marker-end={`url(#${id}-axis-arrow)`}
			/>
			<line
				x1={plot.left + plotWidth / 2}
				x2={plot.left + plotWidth / 2}
				y1={plot.top}
				y2={plot.top + plotHeight}
				class="axis-line"
				marker-start={`url(#${id}-axis-arrow)`}
				marker-end={`url(#${id}-axis-arrow)`}
			/>
			<text x={plot.width / 2} y={plot.top - 30} text-anchor="middle" class="direction-label">
				Hohe Energie
			</text>
			<text
				x={plot.width / 2}
				y={plot.height - plot.bottom + 38}
				text-anchor="middle"
				class="direction-label"
			>
				Niedrige Energie
			</text>
			<text
				x={plot.left - 45}
				y={plot.height / 2}
				text-anchor="middle"
				transform={`rotate(-90 ${plot.left - 45} ${plot.height / 2})`}
				class="direction-label"
			>
				Langsamer
			</text>
			<text
				x={plot.width - plot.right + 45}
				y={plot.height / 2}
				text-anchor="middle"
				transform={`rotate(90 ${plot.width - plot.right + 45} ${plot.height / 2})`}
				class="direction-label"
			>
				Schneller
			</text>
			{#each songPoints as song (song.id)}
				<circle
					cx={x(song.pace)}
					cy={y(song.energy)}
					r="4.2"
					fill={song.color}
					class="song-dot"
					tabindex="0"
					role="button"
					aria-label={`Songdetails für ${song.label} von ${song.artist} anzeigen`}
					onpointerenter={() => onHoverSong(song.id)}
					onpointerleave={() => onHoverSong(null)}
					onfocus={() => onHoverSong(song.id)}
					onblur={() => onHoverSong(null)}
				/>
			{/each}
		</svg>
	</figure>
</article>

<style>
	.diagram {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		font-size: 1rem;
	}

	figure {
		margin: 0;
		padding: 0;
	}

	figure svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0;
		padding: 0;
		overflow: visible;
	}

	.axis-line {
		stroke: var(--light);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	.direction-label {
		fill: var(--light);
		font-family: inherit;
		font-size: 16px;
		font-weight: 600;
	}

	.song-dot {
		stroke: var(--light);
		stroke-opacity: 0.65;
		stroke-width: 0.65;
		vector-effect: non-scaling-stroke;
	}
</style>
