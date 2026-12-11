<script lang="ts" module>
	import { COLOR_VARS } from '#lib/constants.js';

	/** Where in a run a song was played: decides its dot color. */
	export type SongPosition = 'first' | 'last' | 'other';

	export const SONG_POSITION_COLORS: Record<SongPosition, string> = {
		first: COLOR_VARS.yellow,
		last: COLOR_VARS.orange,
		other: COLOR_VARS.blue
	};

	/** Dot colors: where in its run the play was. */
	export const SONG_POSITION_LEGEND = [
		{ color: SONG_POSITION_COLORS.first, text: 'Erster Song eines Laufs', type: 'dot' },
		{ color: SONG_POSITION_COLORS.last, text: 'Letzter Song eines Laufs', type: 'dot' },
		{ color: SONG_POSITION_COLORS.other, text: 'Mitten im Lauf', type: 'dot' }
	] as const;
</script>

<script lang="ts">
	import { extent, scaleLinear, scalePow } from 'd3';
	import { runsAnalysis } from '#lib/runs.ts';
	import { formatPace } from '#lib/metrics.ts';
	import { createSelectionOwner } from '#lib/selection.svelte.ts';
	import Legend from './Legend.svelte';
	import DiagramHeader from '#lib/components/DiagramHeader.svelte';

	let {
		id = 'opposite-diagram',
		title = 'Song-Energie',
		description = 'Jeder Punkt steht für eine Wiedergabe eines Songs im Training.',
		songCount = $bindable(0),
		playCount = $bindable(0),
		hoveredId = $bindable(null),
		allSongsHovered = $bindable(false),
		allSongsSelected = $bindable(false),
		selectedId = $bindable(null),
		showHeader = true
	}: {
		id?: string;
		title?: string;
		description?: string;
		/** Number of different songs among the dots. */
		songCount?: number;
		/** Number of dots: plays shown. */
		playCount?: number;
		/** Song under the pointer (or keyboard focus); all its plays are highlighted. */
		hoveredId?: string | null;
		/** Song selected by clicking; clicking it again deselects it. */
		selectedId?: string | null;
		/** Pointer (or focus) on the diagram but not on a dot: stands for all its songs. */
		allSongsHovered?: boolean;
		/** The diagram's background was clicked: all its songs are selected. */
		allSongsSelected?: boolean;
		/** Show the title and legend above the plot; off when the page shows them elsewhere. */
		showHeader?: boolean;
	} = $props();

	const legendItems = SONG_POSITION_LEGEND;

	/** Slower than this (min/km) on average means walking or standing: says nothing about the music. */
	const MAX_RUNNING_PACE = 8;

	/**
	 * One dot per completed play: the song's energy against my average pace while it played,
	 * colored by where in its run the play was (first, last or in between).
	 */
	const songPoints = runsAnalysis.flatMap((run) => {
		const completed = run.songs_played.filter((song) => !song.skipped);
		return completed.flatMap((song, index) =>
			song.energy === null ||
			song.run_avg_pace_min_km === null ||
			song.run_avg_pace_min_km > MAX_RUNNING_PACE
				? []
				: [
						{
							key: `${run.run_id}-${index}`,
							id: song.track_id,
							label: song.track_name,
							artist: song.artist,
							energy: song.energy,
							pace: song.run_avg_pace_min_km,
							position: (index === 0
								? 'first'
								: index === completed.length - 1
									? 'last'
									: 'other') as SongPosition
						}
					]
		);
	});

	playCount = songPoints.length;
	songCount = new Set(songPoints.map((point) => point.id)).size;

	const selectionOwner = createSelectionOwner('opposite-diagram');

	/** Select one song, or with `null` all songs (the background); again to deselect. */
	function toggleSelected(id: string | null) {
		const isSelected = id === null ? allSongsSelected : selectedId === id;
		selectedId = !isSelected && id !== null ? id : null;
		allSongsSelected = !isSelected && id === null;
		if (isSelected) selectionOwner.release();
		else selectionOwner.claim();
	}

	function handleKeydown(event: KeyboardEvent, id: string | null) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggleSelected(id);
	}

	// Another diagram selected something: drop our selection.
	$effect(() => {
		if (selectionOwner.isOutbid && (selectedId !== null || allSongsSelected)) {
			selectedId = null;
			allSongsSelected = false;
		}
	});

	/** The selected dot is drawn last, so its outline isn't hidden behind its neighbours. */
	const orderedPoints = $derived(
		selectedId === null
			? songPoints
			: [
					...songPoints.filter((song) => song.id !== selectedId),
					...songPoints.filter((song) => song.id === selectedId)
				]
	);

	const plot = { left: 60, right: 60, top: 42, bottom: 42, width: 700, height: 600 };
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

<article class="diagram" aria-label="Song-Energie vs. Pace">
	{#if showHeader}
		<DiagramHeader
			title="Song-Energie vs. Pace"
			titleAside={`${playCount} Wiedergaben`}
			{description}
		/>

		<Legend title="Gehört als:" {legendItems} />
	{/if}

	<figure>
		<svg
			viewBox={`0 0 ${plot.width} ${plot.height}`}
			role="group"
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
			<!-- The background stands for all songs; dots on top of it stand for one each. -->
			<rect
				class="plot-area"
				class:selected={allSongsSelected}
				width={plot.width}
				height={plot.height}
				role="button"
				tabindex="0"
				aria-pressed={allSongsSelected}
				aria-label="Alle Songs nach Energie anzeigen"
				onclick={() => toggleSelected(null)}
				onkeydown={(event) => handleKeydown(event, null)}
				onpointerenter={() => (allSongsHovered = true)}
				onpointerleave={() => (allSongsHovered = false)}
				onfocus={() => (allSongsHovered = true)}
				onblur={() => (allSongsHovered = false)}
			/>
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
				Hohe Song-Energie
			</text>
			<text
				x={plot.width / 2}
				y={plot.height - plot.bottom + 38}
				text-anchor="middle"
				class="direction-label"
			>
				Niedrige Song-Energie
			</text>
			<text
				x={plot.left - 45}
				y={plot.height / 2}
				text-anchor="middle"
				transform={`rotate(-90 ${plot.left - 45} ${plot.height / 2})`}
				class="direction-label"
			>
				Langsamer Lauf
			</text>
			<text
				x={plot.width - plot.right + 45}
				y={plot.height / 2}
				text-anchor="middle"
				transform={`rotate(90 ${plot.width - plot.right + 45} ${plot.height / 2})`}
				class="direction-label"
			>
				Schneller Lauf
			</text>
			{#each orderedPoints as song (song.key)}
				<circle
					cx={x(song.pace)}
					cy={y(song.energy)}
					r="4.2"
					fill={SONG_POSITION_COLORS[song.position]}
					class="song-dot"
					class:selected={selectedId === song.id}
					tabindex="0"
					role="button"
					aria-pressed={selectedId === song.id}
					aria-label={`Songdetails für ${song.label} von ${song.artist} anzeigen (gelaufen mit ${formatPace(song.pace)} min/km)`}
					onclick={() => toggleSelected(song.id)}
					onkeydown={(event) => handleKeydown(event, song.id)}
					onpointerenter={() => (hoveredId = song.id)}
					onpointerleave={() => (hoveredId = null)}
					onfocus={() => (hoveredId = song.id)}
					onblur={() => (hoveredId = null)}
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

	.plot-area {
		fill: transparent;
		cursor: pointer;
		outline: none;
	}

	/* Same white outline as other selections. */
	.plot-area.selected,
	.plot-area:focus-visible {
		stroke: var(--light);
		stroke-width: 3px;
		vector-effect: non-scaling-stroke;
	}

	/* Axes and labels lie on the background but shouldn't block it. */
	.axis-line,
	.direction-label {
		pointer-events: none;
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
		cursor: pointer;
	}

	/* Same white outline as selected tiles and lanes. */
	.song-dot.selected,
	.song-dot:focus-visible {
		stroke-opacity: 1;
		stroke-width: 3px;
		outline: none;
	}
</style>
