<script lang="ts">
	import RunTile from './RunTile.svelte';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
	import { runTracks } from '#lib/runTracks.ts';
	import { BASE_COLORS } from '#lib/constants.js';

	interface RunMetrics {
		avg_pace_min_km: number | null;
		distance_km: number;
		avg_heart_rate: number;
		avg_cadence_spm: number;
		play_count?: number;
	}

	interface RunAnalysis {
		run_id: string;
		start_time?: string;
		summary: RunMetrics;
		songs_played?: SongPlay[];
	}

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

	export interface GridItem {
		id: string;
		label?: string;
		svg: string;
		image?: string;
		analysis?: RunAnalysis;
		hasMusic: boolean;
		playCount?: number;
		comparisonCount?: number;
		runCount?: number;
		artist?: string;
		genre?: string;
		contexts?: SongContext[];
		avgPreviousPace?: number | null;
		avgPaceDelta?: number | null;
	}

	type GridMode = 'runs' | 'songs';
	type SortKey = 'date' | 'avgPaceDelta' | 'label' | keyof RunMetrics;
	type SortDirection = 'asc' | 'desc';
	type MetricKey = 'pace' | 'distance' | 'heartRate' | 'cadence';

	const MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM = 70;
	const MAX_AVERAGE_PACE_MIN_KM = 6.5;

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

	function buildDefaultRuns(): GridItem[] {
		const analysisByRunId = new Map(
			(runsAnalysis as RunAnalysis[]).map((analysis) => [analysis.run_id, analysis])
		);
		return runTracks.map(({ id, svg }) => ({
			id,
			svg,
			analysis: analysisByRunId.get(id),
			hasMusic: Boolean(analysisByRunId.get(id)?.songs_played?.length)
		}));
	}

	function buildDefaultSongs(): GridItem[] {
		const songsById = new Map<
			string,
			{ firstPlay: RunSongPlay; plays: RunSongPlay[]; runIds: Set<string> }
		>();

		for (const run of runsAnalysis as RunAnalysis[]) {
			const seenInRun = new Set<string>();
			const isHalfMarathon = run.run_id === '456577483505';
			const songsInRun = run.songs_played ?? [];

			for (const [index, song] of songsInRun.entries()) {
				const previousSongAvgPace = songsInRun[index - 1]?.run_avg_pace_min_km ?? null;
				if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
				seenInRun.add(song.track_id);

				const playedSong: RunSongPlay = {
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

		return [...songsById.entries()]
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
					song.analysis.summary.avg_pace_min_km < MAX_AVERAGE_PACE_MIN_KM &&
					song.avgPaceDelta < 0 &&
					song.avgPaceDelta >= -MAX_REALISTIC_PACE_IMPROVEMENT_SEC_KM
			);
	}

	const defaultRuns = buildDefaultRuns();
	const defaultSongs = buildDefaultSongs();

	let {
		mode = 'runs',
		items,
		runs,
		selectedId = $bindable<string | null>(null),
		hoveredId = $bindable<string | null>(null),
		activeItem = $bindable<GridItem | undefined>(undefined),
		toggleSelection = mode === 'songs',
		onSelect,
		onHover,
		color = 'var(--blue)',
		tileColor = 'var(--green)',
		showDistanceBestMarker = mode === 'runs',
		sortBy = mode === 'songs' ? 'avgPaceDelta' : null,
		sortDirection = 'asc',
		limit = mode === 'songs' ? 12 : null
	}: {
		mode?: GridMode;
		items?: GridItem[];
		runs?: GridItem[];
		selectedId?: string | null;
		hoveredId?: string | null;
		activeItem?: GridItem | undefined;
		toggleSelection?: boolean;
		onSelect?: (id: string | null) => void;
		onHover?: (id: string | null) => void;
		color?: string;
		tileColor?: string;
		showDistanceBestMarker?: boolean;
		sortBy?: SortKey | null;
		sortDirection?: SortDirection;
		limit?: number | null;
	} = $props();

	let hoveredMetric = $state<MetricKey | null>(null);

	const sourceItems = $derived(
		items ?? runs ?? (mode === 'songs' ? defaultSongs : defaultRuns)
	);

	function handleSelect(id: string) {
		const nextId = toggleSelection && selectedId === id ? null : id;
		selectedId = nextId;
		onSelect?.(nextId);
	}

	function handleHover(id: string | null) {
		hoveredId = id;
		if (!id) hoveredMetric = null;
		onHover?.(id);
	}

	function getSortValue(item: GridItem, key: SortKey): number | string | null {
		if (key === 'label') {
			return item.label ?? null;
		}

		if (key === 'avgPaceDelta') {
			return typeof item.avgPaceDelta === 'number' && Number.isFinite(item.avgPaceDelta)
				? item.avgPaceDelta
				: null;
		}

		if (!item.analysis) return null;

		if (key === 'date') {
			if (!item.analysis.start_time) return null;
			const timestamp = Date.parse(item.analysis.start_time);
			return Number.isFinite(timestamp) ? timestamp : null;
		}

		const value = item.analysis.summary[key];
		return typeof value === 'number' && Number.isFinite(value) ? value : null;
	}

	const sortedItems = $derived.by(() => {
		const ordered = sortBy
			? [...sourceItems].sort((itemA, itemB) => {
					const valueA = getSortValue(itemA, sortBy);
					const valueB = getSortValue(itemB, sortBy);

					if (valueA === null) return valueB === null ? 0 : 1;
					if (valueB === null) return -1;

					const direction = sortDirection === 'asc' ? 1 : -1;

					if (typeof valueA === 'string' && typeof valueB === 'string') {
						return valueA.localeCompare(valueB) * direction;
					}

					const diff = (Number(valueA) - Number(valueB)) * direction;
					if (diff !== 0) return diff;

					if (itemA.label && itemB.label) {
						return itemA.label.localeCompare(itemB.label);
					}
					return 0;
				})
			: sourceItems;

		return limit === null ? ordered : ordered.slice(0, Math.max(0, Math.floor(limit)));
	});

	const activeId = $derived(hoveredId ?? selectedId);

	$effect(() => {
		activeItem = sortedItems.find((item) => item.id === activeId);
	});

	const metricRange = (key: keyof RunMetrics) => {
		const values = sourceItems.flatMap((item) => {
			const summary = item.analysis?.summary;
			const value =
				key === 'distance_km' ? (summary?.play_count ?? summary?.distance_km) : summary?.[key];
			return typeof value === 'number' && Number.isFinite(value) ? [value] : [];
		});

		if (values.length === 0) {
			throw new Error(`No valid values available for metric ${key}`);
		}

		return { min: Math.min(...values), max: Math.max(...values) };
	};

	const metricRanges = $derived({
		avg_pace_min_km: metricRange('avg_pace_min_km'),
		distance_km: metricRange('distance_km'),
		avg_heart_rate: metricRange('avg_heart_rate'),
		avg_cadence_spm: metricRange('avg_cadence_spm')
	});

	const metricColors = $derived.by(() => {
		const availableColors = BASE_COLORS.filter(
			(baseColor) => baseColor !== color && baseColor !== tileColor
		);
		const [pace, distance, heartRate, cadence] = availableColors;

		if (!pace || !distance || !heartRate || !cadence) {
			throw new Error('At least four meter colors must remain after excluding page colors');
		}

		return { pace, distance, heartRate, cadence };
	});
</script>

<section class="runs-grid" style:--grid-color={color} style:--tile-color={tileColor}>
	{#each sortedItems as run (run.id)}
		<RunTile
			{run}
			{metricRanges}
			{metricColors}
			{tileColor}
			{showDistanceBestMarker}
			selected={selectedId === run.id}
			onSelect={handleSelect}
			onHover={handleHover}
			onHoverMetric={(metric: MetricKey | null) => (hoveredMetric = metric)}
			previewMetric={hoveredId !== run.id ? hoveredMetric : null}
		/>
	{/each}
</section>

<style>
	.runs-grid {
		display: grid;
		grid-auto-rows: var(--item-size);
		gap: var(--grid-gap);
		background-color: var(--grid-color);

        /* width: fit-content; */
        /*  max-width: 100%; */
		/* grid-template-columns: repeat(auto-fit, var(--item-size)); */

		--cols: max(
			1,
			round(down, (100cqw + var(--grid-gap)) / (var(--item-size) + var(--grid-gap)))
		);
		width: calc(var(--cols) * var(--item-size) + (var(--cols) - 1) * var(--grid-gap));

		grid-template-columns: repeat(var(--cols), var(--item-size));
	}
</style>