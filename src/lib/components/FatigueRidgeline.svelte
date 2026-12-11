<script lang="ts">
	import { area, max, scaleLinear } from 'd3';
	import fatigue from 'virtual:run-fatigue';
	import { METRICS, formatPace, type MetricColors } from '#lib/metrics.ts';
	import { getGenreRanking, type GenreCount } from '#lib/songs.ts';
	import { createSelectionOwner } from '#lib/selection.svelte.ts';

	type FatigueMetric = 'heartRate' | 'cadence' | 'pace';

	let {
		metricColors,
		metric = $bindable('heartRate'),
		groupBy = 'progress',
		hoveredGenre = $bindable(undefined)
	}: {
		metricColors: MetricColors;
		/** Shown metric; the buttons above the plot switch it. */
		metric?: FatigueMetric;
		/**
		 * Rows: `progress` (tenths of the run, start against end) or `genre` (the genre playing,
		 * most played first, against the median of all samples).
		 */
		groupBy?: 'progress' | 'genre';
		/** With `genre`: the genre under the pointer, e.g. to list its songs. */
		/** With `groupBy="genre"`: the hovered genre, or else the selected one. */
		hoveredGenre?: GenreCount | undefined;
	} = $props();

	const genres = [...getGenreRanking(5), ...getGenreRanking(50)];

	const UNITS: Record<FatigueMetric, string> = {
		heartRate: 'bpm',
		cadence: 'Schritte/min',
		pace: 'min/km'
	};

	const data = $derived(fatigue.metrics[metric]);
	const color = $derived(metricColors[metric]);
	const rows = $derived(groupBy === 'genre' ? data.genres : data.deciles);
	/** Reference lines through all rows: start and end, or all samples. */
	const references = $derived(
		groupBy === 'genre'
			? [{ label: 'Alle', median: data.median }]
			: [
					{ label: 'Start', median: rows[0].median },
					{ label: 'Ende', median: rows.at(-1)!.median }
				]
	);
	const firstIsLower = $derived(
		(references[0].median ?? 0) <= (references.at(-1)!.median ?? 0)
	);

	const plot = { left: 110, right: 24, top: 110, bottom: 64, width: 700 };
	const rowGap = 44;
	const amplitude = 100;
	const height = $derived(plot.top + (rows.length - 1) * rowGap + plot.bottom);
	const baseline = (index: number) => plot.top + index * rowGap;

	const x = $derived(
		scaleLinear()
			.domain(data.domain)
			.range([plot.left, plot.width - plot.right])
	);
	// One scale for all rows, so a flatter, wider curve reads as more spread.
	const y = $derived(
		scaleLinear()
			.domain([0, max(rows, (row) => max(row.density)) ?? 1])
			.range([0, amplitude])
	);

	const areaPath = (values: number[], base: number) =>
		area<number>()
			.x((_, index) => x(data.domain[0] + index * data.step))
			.y0(base)
			.y1((value) => base - y(value))(values) ?? '';

	const ticks = $derived(x.ticks(6));
	/** By progress, the first and last tenth are compared and stand out; genres all do. */
	const isEmphasized = (index: number) =>
		groupBy === 'genre' || index === 0 || index === rows.length - 1;
	const round = (value: number | null) => (value === null ? '–' : Math.round(value));
	/** A value as shown: pace as m:ss, the others rounded. */
	const format = (value: number | null) => (metric === 'pace' ? formatPace(value) : round(value));

	/** Only genre rows lead somewhere (their songs); the tenths of a run are just read. */
	const interactive = $derived(groupBy === 'genre');

	let hoveredIndex = $state<number | null>(null);
	/** Row selected by click, kept when the metric changes (rows stay the same). */
	let selectedIndex = $state<number | null>(null);
	const activeIndex = $derived(hoveredIndex ?? selectedIndex);
	const hovered = $derived(activeIndex === null ? null : rows[activeIndex]);

	const selectionOwner = createSelectionOwner('fatigue-ridgeline');

	/** Click selects a row, clicking it again deselects it (as in the grids). */
	function toggleSelect(index: number) {
		selectedIndex = selectedIndex === index ? null : index;
		if (selectedIndex === null) selectionOwner.release();
		else selectionOwner.claim();
	}

	function handleKey(event: KeyboardEvent, index: number) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggleSelect(index);
	}

	/** Makes a row a toggle button: hover and focus preview it, click selects it. */
	const rowButton = (index: number, row: { label: string; median: number | null }) => ({
		role: 'button',
		tabindex: 0,
		'aria-pressed': selectedIndex === index,
		'aria-label': `${row.label}: Median ${format(row.median)} ${UNITS[metric]}`,
		onpointerenter: () => (hoveredIndex = index),
		onpointerleave: () => (hoveredIndex = null),
		onfocus: () => (hoveredIndex = index),
		onblur: () => (hoveredIndex = null),
		onclick: () => toggleSelect(index),
		onkeydown: (event: KeyboardEvent) => handleKey(event, index)
	});

	// Another diagram selected something: drop our selection.
	$effect(() => {
		if (selectionOwner.isOutbid && selectedIndex !== null) selectedIndex = null;
	});

	// Genres: hand the hovered or selected genre to the page (e.g. to list its songs).
	$effect(() => {
		if (groupBy !== 'genre') return;
		const label = activeIndex === null ? null : rows[activeIndex]?.label;
		hoveredGenre = label ? genres.find((genre) => genre.label === label) : undefined;
	});
</script>

<figure class="ridgeline">
	<div class="metric-switch" role="group" aria-label="Messwert">
		{#each ['heartRate', 'cadence', 'pace'] as const as key (key)}
			<button type="button" aria-pressed={metric === key} onclick={() => (metric = key)}>
				<span class="material-symbols-outlined" aria-hidden="true">{METRICS[key].icon}</span>
				{METRICS[key].label}
			</button>
		{/each}
	</div>

	<svg
		viewBox={`0 0 ${plot.width} ${height}`}
		role="group"
		aria-label={`${METRICS[metric].label} je ${groupBy === 'genre' ? 'Genre' : 'Zehntel des Laufs'}: Median ${rows
			.map((row) => `${row.label}: ${format(row.median)}`)
			.join(', ')} ${UNITS[metric]}.`}
	>
		<!-- Reference medians, carried through all rows. -->
		{#each references as reference, index (reference.label)}
			{#if reference.median !== null}
				<line
					class="median-line"
					x1={x(reference.median)}
					x2={x(reference.median)}
					y1={plot.top - amplitude}
					y2={height - plot.bottom}
				/>
				<!-- Labels point away from each other, so close medians don't overlap. -->
				<text
					class="median-label"
					x={references.length === 1
						? x(reference.median)
						: x(reference.median) + ((index === 0) === firstIsLower ? -6 : 6)}
					y={plot.top - amplitude - 8}
					text-anchor={references.length === 1
						? 'middle'
						: (index === 0) === firstIsLower
							? 'end'
							: 'start'}
				>
					{reference.label}: {format(reference.median)}
				</text>
			{/if}
		{/each}

		{#each rows as row, index (row.label)}
			{@const base = baseline(index)}
			<g
				class="row"
				class:edge={isEmphasized(index)}
				class:active={activeIndex === index}
				class:selected={selectedIndex === index}
				class:interactive
				{...interactive ? rowButton(index, row) : {}}
			>
				<path class="density" d={areaPath(row.density, base)} fill={color} />
				<line class="row-axis" x1={plot.left} x2={plot.width - plot.right} y1={base} y2={base} />
				{#if row.median !== null}
					<line class="median-tick" x1={x(row.median)} x2={x(row.median)} y1={base} y2={base + 7} />
				{/if}
				<text class="row-label" x={plot.left - 14} y={base - 4} text-anchor="end">
					{row.label}
				</text>
			</g>
		{/each}

		{#each ticks as tick (tick)}
			<text class="tick" x={x(tick)} y={height - plot.bottom + 28} text-anchor="middle">{format(tick)}</text>
		{/each}
		<text class="axis-label" x={(plot.left + plot.width - plot.right) / 2} y={height - 8} text-anchor="middle">
			{METRICS[metric].label} ({UNITS[metric]}) →
		</text>
		{#if groupBy === 'progress'}
			<text class="axis-label" x={plot.left - 14} y={height - 8} text-anchor="end">↓ Laufstrecke</text>
		{/if}
	</svg>

	<figcaption aria-live="polite">
		{#if hovered}
			{hovered.label}{groupBy === 'progress' ? ' des Laufs' : ''}: Median {format(hovered.median)}
			{UNITS[metric]}, {hovered.count.toLocaleString('de-DE')} Messpunkte.
		{:else if groupBy === 'genre'}
			{fatigue.runCount} Läufe. Nur Messpunkte, während ich gelaufen (nicht gegangen) bin.
		{:else}
			{fatigue.runCount} Läufe. Nur Messpunkte, während Musik lief und ich gelaufen (nicht gegangen) bin.
		{/if}
	</figcaption>
</figure>

<style>
	.ridgeline {
		margin: 0;
		color: var(--light);
	}

	.metric-switch {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.metric-switch button {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.3rem 0.6rem;
		border: 2px solid var(--light);
		background: transparent;
		color: var(--light);
		font: inherit;
		cursor: pointer;
	}

	.metric-switch button[aria-pressed='true'] {
		background: var(--light);
		color: var(--dark);
	}

	.metric-switch .material-symbols-outlined {
		font-size: 1.1rem;
		font-variation-settings: 'FILL' 1;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	/* The first and last tenth are compared; the tenths between recede. */
	.density {
		fill-opacity: 0.45;
		stroke: var(--light);
		stroke-opacity: 0.6;
		stroke-width: 1;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}

	.row {
		outline: none;
	}

	.row.interactive {
		cursor: pointer;
	}

	.row.interactive .density {
		transition: filter 0.15s;
	}

	/* Hovered row lights up a little, so it's clear it can be clicked. */
	.row.interactive:hover .density,
	.row.interactive:focus-visible .density {
		filter: brightness(1.2);
	}

	.row.edge .density,
	.row.active .density {
		fill-opacity: 0.95;
		stroke-opacity: 1;
		stroke-width: 2;
	}

	/* Selected: a light outline, as on the tiles. */
	.row.selected .density {
		stroke: var(--light);
		stroke-opacity: 1;
		stroke-width: 3;
	}

	.row:focus-visible .density {
		stroke: var(--light);
		stroke-opacity: 1;
		stroke-dasharray: 4 3;
	}

	.row-axis,
	.median-tick {
		stroke: var(--light);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	.row-axis {
		stroke-opacity: 0.6;
	}

	.median-tick {
		stroke-width: 2;
	}

	.median-line {
		stroke: var(--light);
		stroke-width: 1;
		stroke-dasharray: 4 4;
		vector-effect: non-scaling-stroke;
		pointer-events: none;
	}

	text {
		fill: var(--light);
		font-family: inherit;
		pointer-events: none;
	}

	.row-label {
		font-size: 14px;
	}

	.row.edge .row-label {
		font-weight: 700;
	}

	.median-label,
	.axis-label {
		font-size: 14px;
		font-weight: 600;
	}

	.tick {
		font-size: 13px;
	}

	figcaption {
		min-height: 2.6em;
		margin-top: 0.5rem;
		font-size: 0.85rem;
	}
</style>
