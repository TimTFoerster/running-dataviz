<script lang="ts" module>
	export type RaceMetric = 'plays' | 'pace' | 'paceVsUsual';
</script>

<script lang="ts">
	import { easeQuadInOut, max, min, scaleLinear, timer, type Timer } from 'd3';
	import runnerIcon from '#lib/assets/logo.svg';
	import { getGenreRanking, type GenreCount, type GenreSortKey } from '#lib/songs.ts';
	import { formatPace, formatPaceChange } from '#lib/metrics.ts';
	import { createSelectionOwner } from '#lib/selection.svelte.ts';

	/** How long the leader needs to reach the finish line. */
	const DURATION_MS = 4000;
	/** How much the runners may get ahead of / fall behind their average speed mid-race. */
	const WOBBLE = 0.06;
	/** How far (min/km) the shown pace may swing from its final value early in the race. */
	const PACE_SWING = 1.2;
	/** The same for the difference to my usual pace (s/km). */
	const PACE_VS_USUAL_SWING = 40;
	/** Share of the track the genre least faster than usual still covers. */
	const MIN_SHARE = 0.2;
	const SORT_BY: Record<RaceMetric, GenreSortKey> = {
		plays: 'count',
		pace: 'pace',
		paceVsUsual: 'paceVsUsual'
	};

	let {
		metric = 'plays',
		top = 7,
		genres = getGenreRanking(top, { sortBy: SORT_BY[metric] }),
		color = 'var(--orange)',
		lineColor = 'var(--light)',
		partColors = ['var(--blue)', 'var(--green)', 'var(--yellow)'],
		restColor = 'var(--silver)',
		showSubgenres = true,
		activeGenre = $bindable(undefined),
		startLabel = 'Rennen starten',
		restartLabel = 'Nochmal starten'
	}: {
		/**
		 * What the genres race on: `plays` (most played wins, counts shown), `pace`
		 * (fastest average pace wins, bars show speed relative to the fastest genre) or
		 * `paceVsUsual` (the genre I ran most faster than usual to at the same spots wins).
		 */
		metric?: RaceMetric;
		/** Number of genres shown before the rest is summed up as "Other". */
		top?: number;
		/** Genres to race; defaults to the most played genres, ordered by `metric`. */
		genres?: GenreCount[];
		/** Track and runner color. */
		color?: string;
		/** Color of the lanes' dividers, start line and bars. */
		lineColor?: string;
		/** Colors of a genre's subgenres, shown when hovering its bar after the race. */
		partColors?: string[];
		/** Color of the summed-up remaining subgenres. */
		restColor?: string;
		/** Reveal a genre's subgenres when hovering its bar after the race. */
		showSubgenres?: boolean;
		/** The hovered (or focused) genre; only set once the race has finished. */
		activeGenre?: GenreCount | undefined;
		startLabel?: string;
		restartLabel?: string;
	} = $props();

	const maxCount = $derived(max(genres, (genre) => genre.count) ?? 1);
	const fastestPace = $derived(min(genres, (genre) => genre.pace) ?? 1);
	/** Most faster than usual reaches the end; least faster still covers MIN_SHARE. */
	const paceVsUsualScale = $derived.by(() => {
		const deltas = genres.flatMap((genre) => genre.paceVsUsual?.delta ?? []);
		const best = min(deltas) ?? 0;
		const worst = max(deltas) ?? 0;
		return worst === best ? () => 1 : scaleLinear().domain([worst, best]).range([MIN_SHARE, 1]);
	});
	/** Share of the track per play: the most played genre reaches the end. */
	const playsScale = $derived(scaleLinear().domain([0, maxCount]).range([0, 1]));

	/**
	 * Where each runner finishes, as a share of the track: the leader reaches the end.
	 * By pace, a runner covers the share of its speed relative to the fastest genre.
	 */
	const targets = $derived(
		genres.map((genre) => {
			if (metric === 'plays') return playsScale(genre.count);
			if (metric === 'pace') return genre.pace === null ? 0 : fastestPace / genre.pace;
			return genre.paceVsUsual ? paceVsUsualScale(genre.paceVsUsual.delta) : 0;
		})
	);

	function finalValue(genre: GenreCount) {
		if (metric === 'plays') return String(genre.count);
		if (metric === 'pace') return formatPace(genre.pace);
		return genre.paceVsUsual ? formatPaceChange(genre.paceVsUsual.delta) : '–';
	}
	/** Characters of the longest final value, so the value column is wide enough from the start. */
	const valueChars = $derived(max(genres, (genre) => finalValue(genre).length) ?? 1);

	/** Share of the track each runner has covered, 0 to 1. */
	let positions = $state<number[]>([]);
	let status = $state<'ready' | 'running' | 'finished'>('ready');
	/** Race progress in time, 0 to 1. */
	let elapsed = $state(0);
	let raceTimer: Timer | undefined;
	let hoveredIndex = $state<number | null>(null);
	let selectedIndex = $state<number | null>(null);
	/** Lanes can be hovered and selected only once the race is over, so nothing is given away early. */
	const isInteractive = $derived(status === 'finished');
	const canExpand = $derived(showSubgenres && isInteractive);

	const selectionOwner = createSelectionOwner('genre-race');

	function toggleSelected(index: number) {
		if (!isInteractive) return;
		selectedIndex = selectedIndex === index ? null : index;
		if (selectedIndex !== null) selectionOwner.claim();
		else selectionOwner.release();
	}

	// Another diagram selected something: drop our selection.
	$effect(() => {
		if (selectionOwner.isOutbid && selectedIndex !== null) selectedIndex = null;
	});

	function handleKeydown(event: KeyboardEvent, index: number) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggleSelected(index);
	}

	// The hovered genre, or else the selected one. A lane already under the pointer when the
	// race ends counts as hovered.
	$effect(() => {
		const index = hoveredIndex ?? selectedIndex;
		activeGenre = isInteractive && index !== null ? genres[index] : undefined;
	});

	const partColor = (part: GenreCount['parts'][number], index: number) =>
		part.isRest ? restColor : partColors[index % partColors.length];

	/**
	 * The value shown while racing. Plays count up with the runner (its position is its share
	 * of the leader's count). Paces behave like a running average still being calculated:
	 * they swing up and down, ever less, until they settle on the real value.
	 */
	function displayValue(genre: GenreCount, index: number) {
		if (metric === 'plays') return String(Math.round(playsScale.invert(positions[index] ?? 0)));
		const swing =
			(1 - elapsed) ** 2 * Math.sin(2 * Math.PI * (1.7 + index * 0.45) * elapsed + index * 2.1);
		if (metric === 'pace') {
			return genre.pace === null
				? formatPace(null)
				: formatPace(Math.max(0, genre.pace + PACE_SWING * swing));
		}
		return genre.paceVsUsual
			? formatPaceChange(genre.paceVsUsual.delta + PACE_VS_USUAL_SWING * swing)
			: '–';
	}

	function describeValue(genre: GenreCount) {
		if (metric === 'plays')
			return `${genre.count} ${genre.count === 1 ? 'Wiedergabe' : 'Wiedergaben'}`;
		if (metric === 'pace') return `Ø Pace ${formatPace(genre.pace)} min/km`;
		return genre.paceVsUsual
			? `${formatPaceChange(genre.paceVsUsual.delta)} min/km gegenüber meiner üblichen Pace`
			: 'kein Vergleich mit der üblichen Pace';
	}

	const describeParts = (genre: GenreCount) =>
		genre.parts.map((part) => `${part.label} ${part.count}`).join(', ');

	function startRace() {
		raceTimer?.stop();
		selectedIndex = null;
		selectionOwner.release();

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			positions = targets;
			elapsed = 1;
			status = 'finished';
			return;
		}

		positions = targets.map(() => 0);
		elapsed = 0;
		status = 'running';
		raceTimer = timer((milliseconds) => {
			const t = Math.min(1, milliseconds / DURATION_MS);
			elapsed = t;
			positions = targets.map((target, index) => {
				// Each runner gets its own rhythm, so the race looks alive; the wobble fades out
				// towards the end and runners never move backwards.
				const wobble =
					WOBBLE * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * (1.3 + index * 0.37) * t + index);
				const progress = Math.max(0, Math.min(1, easeQuadInOut(t) + wobble));
				return Math.max(positions[index] ?? 0, target * progress);
			});

			if (t === 1) {
				raceTimer?.stop();
				positions = targets;
				status = 'finished';
			}
		});
	}

	$effect(() => () => raceTimer?.stop());
</script>

<figure
	class="genre-race"
	class:finished={status === 'finished'}
	style:--race-color={color}
	style:--line-color={lineColor}
	style:--value-chars={valueChars}
	style:--runner-icon={`url("${runnerIcon}")`}
>


	<button type="button" class="start" onclick={startRace} disabled={status === 'running'}>
		<span class="material-symbols-outlined filled" aria-hidden="true">play_arrow</span>
		{status === 'finished' ? restartLabel : startLabel}
	</button>

	<div class="track" role="group" aria-label="Song-Wiedergaben pro Genre">
		<div class="edge" aria-hidden="true"></div>
		{#each genres as genre, index (genre.label)}
			{@const selected = isInteractive && selectedIndex === index}
			{@const expanded = canExpand && (hoveredIndex === index || selected)}
			<div
				class="lane"
				class:expanded
				class:selected
				class:interactive={isInteractive}
				role="button"
				tabindex={isInteractive ? 0 : undefined}
				aria-pressed={selected}
				aria-disabled={!isInteractive}
				aria-label={`${genre.label}: ${describeValue(genre)}${canExpand ? ` (${describeParts(genre)})` : ''}`}
				onclick={() => toggleSelected(index)}
				onkeydown={(event) => handleKeydown(event, index)}
				onpointerenter={() => (hoveredIndex = index)}
				onpointerleave={() => (hoveredIndex = null)}
				onfocus={() => (hoveredIndex = index)}
				onblur={() => (hoveredIndex = null)}
			>
				<div class="label">{genre.label}</div>
				<div class="course">
					<div class="bar" style:--position={positions[index] ?? 0}>
						<span class="runner" aria-hidden="true"></span>
						{#if canExpand}
							<div class="parts" aria-hidden="true">
								{#each genre.parts as part, partIndex (part.label)}
									<span
										class="part"
										style:--part-color={partColor(part, partIndex)}
										style:flex-grow={part.count}
										title={`${part.label}: ${part.count}`}
									>
										<span class="part-label" style:--chars={part.label.length}>{part.label}</span>
									</span>
								{/each}
							</div>
						{/if}
					</div>
				</div>
				<div class="finish" aria-hidden="true">
					{#if status !== 'ready'}
						{displayValue(genre, index)}
					{/if}
				</div>
			</div>
		{/each}
		<div class="edge" aria-hidden="true"></div>
	</div>
</figure>

<style>
	.genre-race {
		/* All sizes derive from the lane height, matching the proportions of the design. */
		--lane-height: 3rem;
		--gap: calc(var(--lane-height) * 0.08);
		--inset: calc(var(--lane-height) * 0.16);
		--bar-height: calc(var(--lane-height) - 2 * var(--inset));
		--runner-size: calc(var(--bar-height) * 0.9);

		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		margin: 0;
		min-width: 0;
	}

	.track {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr) max-content;
		gap: var(--gap);
		width: 100%;
		background: var(--line-color);
	}

	.edge {
		grid-column: 1 / -1;
		height: var(--gap);
		background: var(--race-color);
	}

	.lane {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		height: var(--lane-height);
	}

	.label,
	.course,
	.finish {
		background: var(--race-color);
	}

	.finish {
		display: flex;
		align-items: center;
		justify-content: center;
		/* Wide enough for the final value, so the layout doesn't shift while it changes. */
		min-width: max(var(--lane-height), calc(var(--value-chars) * 1ch + 2 * var(--inset)));
		padding: 0 var(--inset);
		color: var(--line-color);
		font-size: calc(var(--lane-height) * 0.46);
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.label {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--inset);
		padding: 0 var(--inset) 0 calc(var(--inset) * 2);
		color: var(--line-color);
		font-size: calc(var(--lane-height) * 0.46);
		line-height: 1;
	}

	/* Start line */
	.label::after {
		width: var(--gap);
		height: var(--bar-height);
		background: var(--line-color);
		content: '';
	}

	.course {
		padding: var(--inset);
	}

	.bar {
		position: relative;
		width: calc(var(--runner-size) * 1.2 + (100% - var(--runner-size) * 1.2) * var(--position));
		height: 100%;
		background: var(--line-color);
	}

	.runner {
		position: absolute;
		top: 50%;
		right: calc(var(--runner-size) * 0.1);
		width: var(--runner-size);
		height: var(--runner-size);
		background: var(--race-color);
		mask: var(--runner-icon) center / contain no-repeat;
		transform: translateY(-50%);
		transition: opacity 150ms ease;
	}

	/* Hovering a lane after the race: the bar grows to full width and splits into subgenres. */
	.finished .bar {
		transition: width 150ms ease;
	}

	.lane.expanded .bar {
		width: 100%;
	}

	.lane.expanded .runner {
		opacity: 0;
	}

	.lane.interactive {
		cursor: pointer;
	}

	.lane:focus-visible,
	.lane.selected {
		outline: 3px solid var(--line-color);
		outline-offset: -3px;
		z-index: 1;
	}

	.parts {
		position: absolute;
		inset: 0;
		display: flex;
		opacity: 0;
		transition: opacity 150ms ease;
		pointer-events: none;
	}

	.lane.expanded .parts {
		opacity: 1;
	}

	.part {
		display: flex;
		/* Width proportional to play count (flex-grow); the label scales to fit it. */
		flex-basis: 0;
		container-type: inline-size;
		align-items: center;
		justify-content: center;
		min-width: 0;
		background: var(--part-color);
		color: var(--dark);
		font-size: calc(var(--lane-height) * 0.46);
		line-height: 1;
	}

	.part-label {
		/* Padding lives here, so it doesn't add to the segment widths. */
		max-width: 100%;
		padding: 0 calc(var(--inset) / 2);
		/* Full size if it fits, else shrink to the segment width (an average character is
		   about 0.6em wide; 0.65em leaves some margin for wide letters). */
		font-size: min(1em, calc((100cqi - var(--inset)) / (var(--chars) * 0.65)));
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		.finished .bar,
		.runner,
		.parts {
			transition: none;
		}
	}

	.start {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.5rem 1rem;
		border: 0;
		background: var(--race-color);
		color: var(--line-color);
		font: inherit;
		font-size: 1rem;
		cursor: pointer;
	}

	.start:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.start:focus-visible {
		outline: 3px solid var(--line-color);
		outline-offset: 2px;
	}

    .filled {
        font-variation-settings: 'FILL' 1;
    }
</style>
