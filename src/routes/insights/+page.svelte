<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import SongsGrid from '#lib/components/SongsGrid.svelte';
	import type { SongItem } from '#lib/songs.ts';
	import DataList from '#lib/components/DataList.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';

	const colors = PAGE_COLORS.insights;
	const subtitles = [
		'Songs, bei denen sich die Pace während der Wiedergabe verbessert hat.',
		'Ø-Pace unter 6:30 min/km; Pace-Verbesserung bis 1:10 min/km.'
	];

	let activeSong = $state<SongItem>();
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader
		title="Erkenntnisse"
		{subtitles}
		color={colors.primary}
	/>
	<DataList color={colors.primary}>
		<SongsGrid
			filter="paceImprovement"
			sortBy="paceDelta"
			limit={12}
			bind:activeSong
			color={colors.primary}
			tileColor={colors.secondary}
		/>
	</DataList>
</main>

<SongDetails {activeSong} showComparison ariaLabel="Pace-Differenz des Songs" />

<style>
	main {
		background-color: var(--page-primary);
		display: flex;
		flex-direction: row;
		width: 100%;
	}
</style>