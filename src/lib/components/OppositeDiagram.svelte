<script lang="ts">
	import { BASE_COLORS } from '#lib/constants.js';
	import runsAnalysis from '#lib/assets/data/runs_analysis.json';
    import Legend from './Legend.svelte';
    import DiagramHeader from '#lib/components/DiagramHeader.svelte';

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
		songs_played: SongPlay[];
	}

	interface SongPoint {
		id: string;
		label: string;
		artist: string;
		energy: number;
		pace: number;
		color: string;
	}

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

	const firstSongIds = new Set<string>();
	const lastSongIds = new Set<string>();
	const songData = new Map<
		string,
		{
			label: string;
			artist: string;
			energyValues: number[];
			paceValues: number[];
			hasCompletedPlay: boolean;
		}
	>();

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
				label: song.track_name,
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
	const songPoints: SongPoint[] = [...songData.entries()]
		.filter(([, song]) => song.hasCompletedPlay)
		.map(([id, song]) => {
			const energy = average(song.energyValues);
			const pace = average(song.paceValues);
			return energy === null || pace === null
				? null
				: {
						id,
						label: song.label,
						artist: song.artist,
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
	songCount = [...songData.values()].filter((song) => song.hasCompletedPlay).length;

	const plot = { left: 60, right: 60, top: 42, bottom: 42, width: 700, height: 700 };
	const plotWidth = plot.width - plot.left - plot.right;
	const plotHeight = plot.height - plot.top - plot.bottom;
	const pointInset = 14;
	const paces = $derived(songPoints.map((song) => song.pace));
	const fastestPace = $derived(Math.min(...paces));
	const slowestPace = $derived(Math.max(...paces));
	const paceRange = $derived(slowestPace - fastestPace || 1);
	const xForPace = (pace: number) =>
		plot.left + pointInset + ((slowestPace - pace) / paceRange) * (plotWidth - pointInset * 2);
	const yForEnergy = (energy: number) =>
		plot.top + pointInset + (1 - energy) * (plotHeight - pointInset * 2);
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
					cx={xForPace(song.pace)}
					cy={yForEnergy(song.energy)}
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
