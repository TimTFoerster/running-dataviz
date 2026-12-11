<script lang="ts">
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import SongTileLegend from '#lib/components/SongTileLegend.svelte';
	import MetricLegend from '#lib/components/MetricLegend.svelte';
	import type { SongMetricKey } from '#lib/components/SongTile.svelte';
	import OppositeDiagram, { SONG_POSITION_LEGEND } from '#lib/components/OppositeDiagram.svelte';
	import SongsGrid from '#lib/components/SongsGrid.svelte';
	import GenreRace from '#lib/components/GenreRace.svelte';
	import FatigueRidgeline from '#lib/components/FatigueRidgeline.svelte';
	import SongsList from '#lib/components/SongsList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import { COLOR_VARS, PAGE_COLORS } from '#lib/constants.js';
	import { getMetricColors, type MetricKey, type SortDirection } from '#lib/metrics.ts';
	import { songsByEnergy, songsById, type GenreCount, type SongItem } from '#lib/songs.ts';

	const colors = PAGE_COLORS.wirkung;
	const metricColors = getMetricColors([colors.primary, colors.secondary]);

	let diagramHoveredId = $state<string | null>(null);
	let diagramSelectedId = $state<string | null>(null);
	let allSongsHovered = $state(false);
	let allSongsSelected = $state(false);
	let playedSongCount = $state(0);
	let songPlayCount = $state(0);
	let paceIncreaseSong = $state<SongItem>();
	let paceDecreaseSong = $state<SongItem>();
	let cadenceSong = $state<SongItem>();
	let heartRateSong = $state<SongItem>();
	let gridSong = $state<SongItem>();

	/**
	 * What the tiles in "Alle Songs im Vergleich" show: pace vs. usual, heart rate or cadence
	 * vs. the beat, or all of them (lines only on hover then).
	 */
	let tileMetric = $state<'pace' | 'heartRate' | 'cadence' | 'all'>('pace');
	/** The option hovered in the selection: the tiles preview it, without re-sorting. */
	let hoveredOption = $state<MetricKey | 'all' | null>(null);
	/** Order of the tiles with "Alle", chosen in its sort buttons: by plays, or by a metric. */
	let allSortBy = $state<'playCount' | 'pace' | 'heartRate' | 'cadence' | 'bpm'>('playCount');
	let allSortDirection = $state<SortDirection>('desc');
	const TILE_METRICS: Record<typeof tileMetric, SongMetricKey[]> = {
		pace: ['pace'],
		heartRate: ['heartRate', 'bpm'],
		cadence: ['cadence', 'bpm'],
		all: ['pace', 'heartRate', 'cadence', 'bpm']
	};
	/**
	 * What the tiles show: the hovered option as a preview, else the selected one. Clicking an
	 * option selects it, which also filters and sorts the tiles (see TILE_ORDER).
	 */
	const shownOption = $derived(
		hoveredOption === 'pace' ||
			hoveredOption === 'heartRate' ||
			hoveredOption === 'cadence' ||
			hoveredOption === 'all'
			? hoveredOption
			: tileMetric
	);
	const tileMetrics = $derived(TILE_METRICS[shownOption]);
	const tileBeatOf = $derived(shownOption === 'heartRate' ? 'heartRate' : 'cadence');
	/**
	 * With all metrics, the BPM can't share the cadence color: it takes the one color the song
	 * tiles don't use otherwise (distance's).
	 */
	const tileBpmColor = $derived(shownOption === 'all' ? metricColors.distance : undefined);
	/**
	 * Filter and order of the tiles per shown metric, closest first: most faster than usual,
	 * or heart rate or cadence closest to the beat.
	 */
	const TILE_ORDER = {
		pace: { filter: 'paceVsUsual', sortBy: 'paceVsUsual', sortDirection: 'asc' },
		heartRate: { filter: 'heartRateVsBpm', sortBy: 'heartRateVsBpm', sortDirection: 'asc' },
		cadence: { filter: 'cadenceVsBpm', sortBy: 'cadenceVsBpm', sortDirection: 'asc' },
		// All metrics have no single comparison: all played songs, in the order of the sort
		// buttons shown then (most played first by default).
		all: { filter: 'played', sortBy: 'playCount', sortDirection: 'desc' }
	} as const;
	/**
	 * Over all songs, warm-up, walking and far-off beats stretch the heart rate and cadence
	 * scales, so most lines look flat: ignore the outer 10 % on each side instead of 2 %.
	 */
	const EXPLORE_RANGE_TRIM = { heartRate: 0.1, cadence: 0.1 };
	const TILE_SUBTITLES: Record<typeof tileMetric, string> = {
		pace: 'Meine Pace während des Songs, verglichen mit meiner üblichen Pace an denselben Stellen.',
		heartRate: 'Mein Puls während des Songs, verglichen mit der Song-BPM',
		cadence: 'Mein Schrittfrequenz während des Songs, verglichen mit der Song-BPM',
		all: 'Pace, Puls und Schrittfrequenz während des Songs, dazu die Song-BPM gestrichelt. Fahre über einen Song oder über „Alle“, um die Linien zu sehen.'
	};
	let paceGenre = $state<GenreCount>();
	/** Genre hovered in the genre ridgeline. */
	let ridgelineGenre = $state<GenreCount>();
	const activeGenre = $derived(ridgelineGenre ?? paceGenre);
	const genreSongMetric = $derived(ridgelineGenre ? 'plays' : 'pace');
	// Side panel, first match wins: a hovered dot, the hovered diagram (all songs), a genre,
	// the selected diagram (all songs), a selected song. Only one item is selected at a time.
	const songById = (id: string | null) => (id ? songsById.get(id) : undefined);
	const showAllSongs = $derived(allSongsHovered || (allSongsSelected && !activeGenre));
	const activeSong = $derived(
		songById(diagramHoveredId) ??
			(showAllSongs || activeGenre
				? undefined
				: (songById(diagramSelectedId) ??
					paceIncreaseSong ??
					paceDecreaseSong ??
					cadenceSong ??
					heartRateSong ??
					gridSong))
	);

	const paceComparison =
		'Meine Pace während eines Songs, verglichen mit meiner üblichen Pace an denselben Stellen. Aufwärmen und Auslaufen fallen dabei heraus, weil sie meist an denselben Stellen stattfinden. Ohne selten gelaufene Strecken.';
</script>

<ChapterPage
	page="wirkung"
	lead="Treibt mich Musik an, oder laufe ich einfach mein Tempo? Ich vergleiche meine Pace während eines Songs mit meiner üblichen Pace an denselben Stellen, damit Hügel und Kurven nicht mitzählen."
>
	<StorySection title="Songs, die mich am meisten beschleunigt haben" description={paceComparison}>
		{#snippet aside()}
			<SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={['pace']} />
		{/snippet}
		<SongsGrid
			filter="paceIncrease"
			sortBy="paceVsUsual"
			limit={6}
			bind:activeSong={paceIncreaseSong}
			color={colors.primary}
			tileColor={colors.secondary}
			metrics={['pace']}
		/>
	</StorySection>

	<StorySection title="Songs, die mich am meisten gebremst haben" description={paceComparison}>
		{#snippet aside()}
			<SongTileLegend color={colors.primary} tileColor={colors.secondary} metrics={['pace']} />
		{/snippet}
		<SongsGrid
			filter="paceDecrease"
			sortBy="paceVsUsual"
			sortDirection="desc"
			limit={6}
			bind:activeSong={paceDecreaseSong}
			color={colors.primary}
			tileColor={colors.secondary}
			metrics={['pace']}
		/>
	</StorySection>

	<StorySection
		title="Genre-Rennen nach Pace"
		description="Bei welchem Genre bin ich im Schnitt am schnellsten gelaufen?"
	>
		<GenreRace
			color={COLOR_VARS.blue}
			metric="pace"
			top={5}
			showSubgenres={false}
			bind:activeGenre={paceGenre}
		/>
	</StorySection>

	<StorySection
		title="Puls, Kadenz und Pace je Genre"
		subtitle="Verteilung während der Songs eines Genres"
		description="Wie verteilen sich meine Werte, je nachdem welches Genre gerade lief? Die gestrichelte Linie zeigt den Median aller Messpunkte. Fahre über ein Genre, um seine Songs zu sehen."
	>
		<FatigueRidgeline groupBy="genre" {metricColors} bind:hoveredGenre={ridgelineGenre} />
	</StorySection>

	<StorySection
		title="Song-Energie vs. Pace"
		subtitle="{songPlayCount} Wiedergaben von {playedSongCount} Songs"
		description="Spotify bewertet Songs nach 'Energie'. Jeder Punkt steht für eine Wiedergabe: die Energie des Songs und meine Pace, während er lief. Gehen und Stehen (langsamer als 8:00 min/km) zählen nicht."
	>
		{#snippet aside()}
			<Legend title="Gehört als:" legendItems={SONG_POSITION_LEGEND} layout="column" />
		{/snippet}
		<OppositeDiagram
			id="song-energy"
			showHeader={false}
			bind:songCount={playedSongCount}
			bind:playCount={songPlayCount}
			bind:hoveredId={diagramHoveredId}
			bind:selectedId={diagramSelectedId}
			bind:allSongsHovered
			bind:allSongsSelected
		/>
	</StorySection>

	<StorySection
		title="Songs, die zu meiner Kadenz passen"
		description="Wie nah meine Schrittfrequenz (durchgezogen) am Takt des Songs (gestrichelt) lag, über den ganzen Song gemittelt. Halbes und doppeltes Tempo zählen auch: 170 Schritte zu 85 BPM sind ebenfalls im Takt."
	>
		{#snippet aside()}
			<SongTileLegend
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={['cadence', 'bpm']}
			/>
		{/snippet}
		<SongsGrid
			filter="cadenceVsBpm"
			sortBy="cadenceVsBpm"
			limit={6}
			bind:activeSong={cadenceSong}
			color={colors.primary}
			tileColor={colors.secondary}
			metrics={['cadence', 'bpm']}
		/>
	</StorySection>

	<StorySection
		title="Songs, die zu meinem Puls passen"
		description="Wie nah mein Puls (durchgezogen) am Takt des Songs (gestrichelt) lag, über den ganzen Song gemittelt. Auch hier zählen halbes und doppeltes Tempo: ein Puls von 170 passt zu einem Song mit 85 BPM."
	>
		{#snippet aside()}
			<SongTileLegend
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={['heartRate', 'bpm']}
				beatOf="heartRate"
			/>
		{/snippet}
		<SongsGrid
			filter="heartRateVsBpm"
			sortBy="heartRateVsBpm"
			limit={6}
			bind:activeSong={heartRateSong}
			color={colors.primary}
			tileColor={colors.secondary}
			metrics={['heartRate', 'bpm']}
			beatOf="heartRate"
		/>
	</StorySection>

	{#snippet explore()}
		<StorySection
			title="Alle Songs im Vergleich"
			stickyText
			subtitle={TILE_SUBTITLES[tileMetric]}
			description={paceComparison}
		>
			{#snippet aside()}
				<MetricLegend
					color={colors.primary}
					tileColor={colors.secondary}
					metrics={['pace', 'heartRate', 'cadence']}
					selectTitle="Auf den Covern zeigen"
					selectAll={{ label: 'Alle', icon: 'stacked_line_chart' }}
					bind:selected={tileMetric}
					bind:hovered={hoveredOption}
				/>
				{#if tileMetric === 'all'}
					<MetricLegend
						color={colors.primary}
						tileColor={colors.secondary}
						metrics={['pace', 'heartRate', 'cadence', 'bpm']}
						defaultSort={{
							key: 'playCount',
							label: 'Wiedergaben',
							icon: 'play_arrow',
							direction: 'desc'
						}}
						colorOverrides={{ bpm: metricColors.distance }}
						bind:sortBy={allSortBy}
						bind:sortDirection={allSortDirection}
					/>
				{/if}
				<SongTileLegend
					color={colors.primary}
					tileColor={colors.secondary}
					metrics={tileMetrics}
					beatOf={tileBeatOf}
					showUsualPace={shownOption !== 'all'}
					bpmColor={tileBpmColor}
				/>
			{/snippet}
			<SongsGrid
				filter={TILE_ORDER[tileMetric].filter}
				sortBy={tileMetric === 'all' ? allSortBy : TILE_ORDER[tileMetric].sortBy}
				sortDirection={tileMetric === 'all'
					? allSortDirection
					: TILE_ORDER[tileMetric].sortDirection}
				bind:activeSong={gridSong}
				color={colors.primary}
				tileColor={colors.secondary}
				metrics={tileMetrics}
				beatOf={tileBeatOf}
				rangeTrim={EXPLORE_RANGE_TRIM}
				showUsualPace={shownOption !== 'all'}
				bpmColor={tileBpmColor}
				linesOnHover={tileMetric === 'all' && hoveredOption === null}
			/>
		</StorySection>
	{/snippet}

	{#snippet aside()}
		{#if !activeSong && (activeGenre || showAllSongs)}
			<SongsList
				paceColor={metricColors.pace}
				genre={activeGenre}
				songs={showAllSongs ? songsByEnergy : null}
				title="Alle Songs"
				subtitle="Nach Energie sortiert"
				songMetric={showAllSongs ? 'energy' : genreSongMetric}
			/>
		{:else}
			<SongDetails {activeSong} ariaLabel="Details des Songs" />
		{/if}
	{/snippet}
</ChapterPage>
