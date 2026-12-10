<script lang="ts" module>
	/** Dot colors: where in a run the song was played. */
	export const SONG_POSITION_LEGEND = [
		{ color: 'var(--green)', text: 'Erster Song im Training', type: 'dot' },
		{ color: 'var(--orange)', text: 'Letzter Song im Training', type: 'dot' },
		{ color: 'var(--blue)', text: 'Irgendwann im Training', type: 'dot' }
	] as const;
</script>

<script lang="ts">
	import { extent, scaleLinear, scalePow } from 'd3';
	import { BASE_COLORS } from '#lib/constants.js';
	import { runsAnalysis } from '#lib/runs.ts';
	import { allSongs, songsByEnergy } from '#lib/songs.ts';
	import { createSelectionOwner } from '#lib/selection.svelte.ts';
	import Legend from './Legend.svelte';
	import DiagramHeader from '#lib/components/DiagramHeader.svelte';

	let {
		id = 'opposite-diagram',
		title = 'Song-Energie',
		description = 'Jeder Punkt steht für einen im Training gehörten Song.',
		songCount = $bindable(0),
		hoveredId = $bindable(null),
		allSongsHovered = $bindable(false),
		allSongsSelected = $bindable(false),
		selectedId = $bindable(null),
		showHeader = true
	}: {
		id?: string;
		title?: string;
		description?: string;
		songCount?: number;
		/** Song under the pointer (or keyboard focus). */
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

	songCount = allSongs.filter((song) => song.playCount > 0).length;

	/** One dot per song: average energy of the song against average pace while it played. */
	const songPoints = songsByEnergy.map(({ id, label, artist, summary }) => ({
		id,
		label,
		artist,
		energy: summary.energy!,
		pace: summary.pace!,
		color: firstSongIds.has(id)
			? BASE_COLORS[2]
			: lastSongIds.has(id)
				? BASE_COLORS[5]
				: BASE_COLORS[0]
	}));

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
			titleAside={`${songPoints.length} Songs`}
			description="Jeder Punkt steht für einen im Training gehörten Song."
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
			{#each orderedPoints as song (song.id)}
				<circle
					cx={x(song.pace)}
					cy={y(song.energy)}
					r="4.2"
					fill={song.color}
					class="song-dot"
					class:selected={selectedId === song.id}
					tabindex="0"
					role="button"
					aria-pressed={selectedId === song.id}
					aria-label={`Songdetails für ${song.label} von ${song.artist} anzeigen`}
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
