<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import { BASE_COLORS } from '#lib/constants.js';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';

	interface SongPlay {
		track_id: string;
		track_name: string;
		artist: string;
		skipped: boolean;
		energy: number | null;
		run_avg_pace_min_km: number | null;
	}

	interface RunAnalysis {
		run_id: string;
		summary: { distance_km: number };
		songs_played: SongPlay[];
	}

	interface SongPoint {
		id: string;
		energy: number;
		pace: number;
		color: string;
	}

	const firstSongIds = new Set<string>();
	const lastSongIds = new Set<string>();
	const songData = new Map<
		string,
		{
			name: string;
			artist: string;
			energyValues: number[];
			paceValues: number[];
			hasCompletedPlay: boolean;
		}
	>();
	const totalDistanceKm = (runsAnalysis as RunAnalysis[]).reduce(
		(total, run) => total + run.summary.distance_km,
		0
	);

	for (const run of runsAnalysis as RunAnalysis[]) {
		const completedSongs = run.songs_played.filter((song) => !song.skipped);
		if (completedSongs.length > 0) {
			firstSongIds.add(completedSongs[0].track_id);
			lastSongIds.add(completedSongs[completedSongs.length - 1].track_id);
		}

		const seenInRun = new Set<string>();
		const isHalfMarathon = run.run_id === '456577483505';
		for (const song of run.songs_played) {
			if (isHalfMarathon && seenInRun.has(song.track_id)) continue;
			seenInRun.add(song.track_id);

			const entry = songData.get(song.track_id) ?? {
				name: song.track_name,
				artist: song.artist,
				energyValues: [],
				paceValues: [],
				hasCompletedPlay: false
			};
			if (typeof song.energy === 'number' && Number.isFinite(song.energy)) {
				entry.energyValues.push(song.energy);
			}
			if (
				typeof song.run_avg_pace_min_km === 'number' &&
				Number.isFinite(song.run_avg_pace_min_km)
			) {
				entry.paceValues.push(song.run_avg_pace_min_km);
			}
			entry.hasCompletedPlay ||= !song.skipped;
			songData.set(song.track_id, entry);
		}
	}

	const average = (values: number[]) =>
		values.length > 0 ? values.reduce((total, value) => total + value, 0) / values.length : null;
	const playedSongCount = [...songData.values()].filter((song) => song.hasCompletedPlay).length;
	const songPoints: SongPoint[] = [...songData.entries()]
		.filter(([, song]) => song.hasCompletedPlay)
		.map(([id, song]) => {
			const energy = average(song.energyValues);
			const pace = average(song.paceValues);
			return energy === null || pace === null
				? null
				: {
						id,
						energy,
						pace,
						color: firstSongIds.has(id)
							? BASE_COLORS[2]
							: lastSongIds.has(id)
								? BASE_COLORS[5]
								: BASE_COLORS[0]
					};
		})
		.filter((song): song is SongPoint => song !== null);

	const paces = songPoints.map((song) => song.pace);
	const fastestPace = Math.min(...paces);
	const slowestPace = Math.max(...paces);
	const paceRange = slowestPace - fastestPace || 1;
	const plot = { left: 96, right: 96, top: 82, bottom: 82, width: 700, height: 700 };
	const plotWidth = plot.width - plot.left - plot.right;
	const plotHeight = plot.height - plot.top - plot.bottom;
	const pointInset = 14;
	const xForPace = (pace: number) =>
		plot.left + pointInset + ((slowestPace - pace) / paceRange) * (plotWidth - pointInset * 2);
	const yForEnergy = (energy: number) =>
		plot.top + pointInset + (1 - energy) * (plotHeight - pointInset * 2);

	const colors = {
		first: BASE_COLORS[2],
		last: BASE_COLORS[5],
		other: BASE_COLORS[0]
	};
</script>

<svelte:head>
	<title>Meine kleine Olympiade</title>
	<meta name="description" content="Läufe, Musik und Diagramme aus meiner kleinen Olympiade." />
</svelte:head>

<header class="site-header">
	<Header />
</header>

<div class="page-content">
	<main>
		<section class="overview" aria-labelledby="page-title">
			<div class="overview-copy">
				<p class="eyebrow">im Olympiapark München</p>
				<h1 id="page-title">Meine kleine Olympiade</h1>
				<p class="intro">
					In der ersten Jahreshälfte 2026 habe ich für den Halbmarathon im Englischen Garten
					trainiert. Wie hat das Hören von Musik meine Läufe beeinflusst?
				</p>
			</div>
			<div class="stats" aria-label="Zusammenfassung">
				<div><strong>{Math.round(totalDistanceKm)}</strong><span>km gelaufen</span></div>
				<div>
					<strong>{(runsAnalysis as RunAnalysis[]).length}</strong><span>Trainingsläufe</span>
				</div>
				<div><strong>{playedSongCount}</strong><span>Songs gehört</span></div>
			</div>
		</section>

		<section class="diagram-list" aria-label="Diagramme">
			<article class="diagram" aria-labelledby="opposite-title">
				<header class="diagram-heading">
					<div>
						<p class="diagram-index">01 / DIAGRAMM</p>
						<h2 id="opposite-title">Opposite Diagram</h2>
						<p class="diagram-subtitle">Auch: 2×2 Diagramm, 2×2 Matrix</p>
					</div>
					<p class="song-total">{songPoints.length} Songs</p>
				</header>

				<figure>
					<svg
						viewBox={`0 0 ${plot.width} ${plot.height}`}
						role="img"
						aria-label="Songenergie im Verhältnis zur durchschnittlichen Laufpace beim Hören"
					>
						<defs>
							<marker
								id="axis-arrow"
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
							marker-start="url(#axis-arrow)"
							marker-end="url(#axis-arrow)"
						/>
						<line
							x1={plot.left + plotWidth / 2}
							x2={plot.left + plotWidth / 2}
							y1={plot.top}
							y2={plot.top + plotHeight}
							class="axis-line"
							marker-start="url(#axis-arrow)"
							marker-end="url(#axis-arrow)"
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
								cx={xForPace(song.pace)}
								cy={yForEnergy(song.energy)}
								r="4.2"
								fill={song.color}
								class="song-dot"
							/>
						{/each}
					</svg>
				</figure>
			</article>
		</section>
	</main>

	<aside aria-label="Beschreibung und Legende">
		<h2>Beschreibung</h2>
		<p>
			Jeder Punkt steht für einen Song. Seine Position zeigt die durchschnittliche Energie und die
			durchschnittliche Pace aller erfassten Wiedergaben.
		</p>
		<section class="legend-section">
			<h3>Legende: Wann lief der Song im Training?</h3>
			<ul class="legend">
				<li><span class="swatch" style:--swatch={colors.first}></span><span>Erster Song</span></li>
				<li><span class="swatch" style:--swatch={colors.last}></span><span>Letzter Song</span></li>
				<li><span class="swatch" style:--swatch={colors.other}></span><span>Alle anderen</span></li>
			</ul>
		</section>
		<section class="reference-section">
			<h3>Achsen</h3>
			<p><strong>Y:</strong> Energie des Songs. Je höher, desto energiereicher.</p>
			<p>
				<strong>X:</strong> Durchschnittliche Laufpace während des Songs. Weiter rechts bedeutet schneller.
			</p>
		</section>
		<section class="reference-section">
			<h3>Referenz</h3>
			<p>
				Songenergie und Laufpace werden pro Song über alle Wiedergaben gemittelt. Bei Songs, die in
				verschiedenen Läufen sowohl zuerst als auch zuletzt liefen, hat „Erster Song“ Vorrang.
			</p>
		</section>
	</aside>
</div>

<style>
	.site-header {
		position: sticky;
		top: 0;
		z-index: 2;
		align-self: flex-start;
		flex: 0 0 auto;
		height: 100vh;
	}

	.page-content {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 19rem;
		align-items: stretch;
		flex: 1 1 auto;
		min-width: 0;
		height: 100vh;
		overflow-y: auto;
		background: var(--violet);
		color: var(--light);
	}

	main {
		min-width: 0;
		padding: 1.5rem 2rem 4rem;
	}

	.overview {
		display: grid;
		grid-template-columns: minmax(15rem, 1fr) auto;
		align-items: start;
		gap: 1.5rem;
		min-height: 18rem;
		padding: 0 0 2rem;
	}

	.overview-copy {
		max-width: 34rem;
		text-align: right;
		justify-self: end;
	}

	.eyebrow {
		margin: 0 0 0.4rem;
		font-size: 0.95rem;
	}

	h1 {
		font-size: clamp(2.4rem, 5vw, 3.5rem);
		line-height: 1;
	}

	.intro {
		max-width: 24rem;
		margin: 1.2rem 0 0 auto;
		line-height: 1.2;
	}

	.stats {
		display: flex;
		/* Removed unused figcaption styling */
	}

	.stats strong {
		font-size: 3rem;
		font-weight: 400;
		line-height: 1;
	}

	.stats span {
		margin-top: 0.35rem;
		font-size: 0.9rem;
	}

	.diagram-list {
		display: grid;
		gap: 4rem;
	}

	.diagram {
		min-width: 0;
	}

	.diagram-heading {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}

	.diagram-index {
		margin-bottom: 0.35rem;
		font-size: 0.72rem;
		letter-spacing: 0.06em;
	}

	.diagram-heading h2 {
		margin: 0;
		font-size: 1.65rem;
	}

	.diagram-subtitle,
	.song-total {
		margin-top: 0.25rem;
		font-size: 0.82rem;
	}

	.song-total {
		white-space: nowrap;
	}

	figure {
		margin: 0;
	}

	figure svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.axis-line {
		stroke: var(--light);
		vector-effect: non-scaling-stroke;
	}

	.axis-line {
		stroke-width: 1;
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

	aside {
		min-width: 0;
		padding: 1.5rem 1.25rem;
		background: var(--light);
		color: var(--dark);
	}

	aside h2 {
		margin-bottom: 1rem;
		font-size: 1rem;
	}

	aside p {
		font-size: 0.9rem;
		line-height: 1.3;
	}

	.legend-section,
	.reference-section {
		margin-top: 2rem;
	}

	aside h3 {
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
		font-weight: 400;
	}

	.legend {
		display: grid;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.9rem;
	}

	.swatch {
		width: 0.7rem;
		height: 0.7rem;
		flex: 0 0 auto;
		border-radius: 50%;
		background: var(--swatch);
	}

	.reference-section p + p {
		margin-top: 0.75rem;
	}

	@media (max-width: 900px) {
		.page-content {
			grid-template-columns: minmax(0, 1fr) 15rem;
		}

		main {
			padding-inline: 1.25rem;
		}

		.overview {
			grid-template-columns: 1fr;
			min-height: auto;
			padding-bottom: 3rem;
		}

		.overview-copy {
			grid-row: 2;
		}
	}

	@media (max-width: 650px) {
		:global(body) {
			display: block;
		}

		.site-header {
			position: sticky;
			height: 4.5rem;
		}

		:global(.site-header nav.site-navigation) {
			width: 100%;
			height: 4.5rem;
			flex-direction: row;
			overflow-x: auto;
		}

		:global(.site-header nav.site-navigation > *) {
			width: 4.5rem;
			height: 4.5rem;
			flex: 0 0 4.5rem;
		}

		:global(.site-header nav.site-navigation > div:last-child) {
			display: none;
		}

		:global(.site-header nav.site-navigation .nav-btn) {
			align-items: end;
			padding: 0.35rem;
			font-size: 0.68rem;
		}

		.page-content {
			height: calc(100dvh - 4.5rem);
			grid-template-columns: minmax(0, 1fr);
		}

		main {
			padding: 1.25rem 1rem 2rem;
		}

		.stats {
			justify-content: space-between;
			gap: 0.5rem;
		}

		.stats strong {
			font-size: 2.2rem;
		}

		.stats span {
			font-size: 0.72rem;
		}

		h1 {
			font-size: 2.4rem;
		}

		.diagram-heading h2 {
			font-size: 1.35rem;
		}

		aside {
			padding: 1.25rem 1rem 2rem;
		}
	}
</style>
