<script lang="ts">
	import runnerIcon from '#lib/assets/logo.svg';
	import { getGenreRanking, type GenreCount } from '#lib/songs.ts';

	/** How long the leader needs to reach the finish line. */
	const DURATION_MS = 4000;
	/** How much the runners may get ahead of / fall behind their average speed mid-race. */
	const WOBBLE = 0.06;

	let {
		top = 7,
		genres = getGenreRanking(top),
		color = 'var(--orange)',
		lineColor = 'var(--light)',
		partColors = ['var(--blue)', 'var(--green)', 'var(--yellow)'],
		restColor = 'var(--silver)',
		startLabel = 'Rennen starten',
		restartLabel = 'Nochmal starten'
	}: {
		/** Number of genres shown before the rest is summed up as "Other". */
		top?: number;
		/** Genres and play counts to race; defaults to the top genres of all song plays. */
		genres?: GenreCount[];
		/** Track and runner color. */
		color?: string;
		/** Color of the lanes' dividers, start line and bars. */
		lineColor?: string;
		/** Colors of a genre's subgenres, shown when hovering its bar after the race. */
		partColors?: string[];
		/** Color of the summed-up remaining subgenres. */
		restColor?: string;
		startLabel?: string;
		restartLabel?: string;
	} = $props();

	const maxCount = $derived(Math.max(...genres.map((genre) => genre.count), 1));
	/** Digits of the largest count, so the count column is wide enough from the start. */
	const countDigits = $derived(String(maxCount).length);

	/** Share of the track each runner has covered, 0 to 1. */
	let positions = $state<number[]>([]);
	let status = $state<'ready' | 'running' | 'finished'>('ready');
	let frame: number | undefined;
	/** Lane whose subgenres are shown; only once the race is over. */
	let expandedIndex = $state<number | null>(null);
	const canExpand = $derived(status === 'finished');

	const partColor = (part: GenreCount['parts'][number], index: number) =>
		part.isRest ? restColor : partColors[index % partColors.length];

	const describeParts = (genre: GenreCount) =>
		genre.parts.map((part) => `${part.label} ${part.count}`).join(', ');

	const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

	function startRace() {
		if (frame !== undefined) cancelAnimationFrame(frame);
		expandedIndex = null;
		const targets = genres.map((genre) => genre.count / maxCount);

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			positions = targets;
			status = 'finished';
			return;
		}

		positions = targets.map(() => 0);
		status = 'running';
		const startTime = performance.now();

		const step = (now: number) => {
			const t = Math.min(1, (now - startTime) / DURATION_MS);
			positions = targets.map((target, index) => {
				// Each runner gets its own rhythm, so the race looks alive; the wobble fades out
				// towards the end and runners never move backwards.
				const wobble =
					WOBBLE * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * (1.3 + index * 0.37) * t + index);
				const progress = Math.max(0, Math.min(1, easeInOut(t) + wobble));
				return Math.max(positions[index] ?? 0, target * progress);
			});

			if (t < 1) {
				frame = requestAnimationFrame(step);
			} else {
				positions = targets;
				status = 'finished';
				frame = undefined;
			}
		};
		frame = requestAnimationFrame(step);
	}

	$effect(() => () => {
		if (frame !== undefined) cancelAnimationFrame(frame);
	});
</script>

<figure
	class="genre-race"
	class:finished={status === 'finished'}
	style:--race-color={color}
	style:--line-color={lineColor}
	style:--count-digits={countDigits}
	style:--runner-icon={`url("${runnerIcon}")`}
>
	<div class="track" role="list" aria-label="Song-Wiedergaben pro Genre">
		<div class="edge" aria-hidden="true"></div>
		{#each genres as genre, index (genre.label)}
			{@const expanded = canExpand && expandedIndex === index}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex: focus reveals the subgenres -->
			<div
				class="lane"
				class:expanded
				role="listitem"
				tabindex={canExpand ? 0 : undefined}
				aria-label={`${genre.label}: ${genre.count} ${genre.count === 1 ? 'Wiedergabe' : 'Wiedergaben'}${canExpand ? ` (${describeParts(genre)})` : ''}`}
				onpointerenter={() => (expandedIndex = index)}
				onpointerleave={() => (expandedIndex = null)}
				onfocus={() => (expandedIndex = index)}
				onblur={() => (expandedIndex = null)}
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
										<span class="part-label">{part.label}</span>
									</span>
								{/each}
							</div>
						{/if}
					</div>
				</div>
				<div class="finish" aria-hidden="true">
					{#if status !== 'ready'}
						<!-- Counts up with the runner: its position is its share of the leader's count. -->
						{Math.round((positions[index] ?? 0) * maxCount)}
					{/if}
				</div>
			</div>
		{/each}
		<div class="edge" aria-hidden="true"></div>
	</div>

	<button type="button" class="start" onclick={startRace} disabled={status === 'running'}>
		<span class="material-symbols-outlined" aria-hidden="true">sports_score</span>
		{status === 'finished' ? restartLabel : startLabel}
	</button>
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
		/* Wide enough for the final count, so the layout doesn't shift while counting up. */
		min-width: max(var(--lane-height), calc(var(--count-digits) * 1ch + 2 * var(--inset)));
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

	.lane:focus-visible {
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
		/* At least as wide as its label; the remaining space is shared by play count. */
		flex-basis: auto;
		flex-shrink: 1;
		align-items: center;
		justify-content: center;
		min-width: 0;
		padding: 0 var(--inset);
		background: var(--part-color);
		color: var(--dark);
		font-size: calc(var(--lane-height) * 0.33);
		line-height: 1;
	}

	.part-label {
		overflow: hidden;
		text-overflow: ellipsis;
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
</style>
