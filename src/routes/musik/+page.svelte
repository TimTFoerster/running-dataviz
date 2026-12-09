<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import DataHeader from '#lib/components/DataHeader.svelte';
	import DataList from '#lib/components/DataList.svelte';
	import SongsGrid from '#lib/components/SongsGrid.svelte';
	import SongDetails from '#lib/components/SongDetails.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';
	import type { SongItem } from '#lib/songs.ts';

	const colors = PAGE_COLORS.musik;
	const subtitles = [
		'Musik, die während meiner Läufe gespielt wurde.',
		'Die Werte zeigen den Durchschnitt aller Wiedergaben pro Song.'
	];

	let activeSong = $state<SongItem>();
</script>

<header>
	<Header />
</header>

<main style:--page-primary={colors.primary}>
	<DataHeader
		title="Musik"
		{subtitles}
		color={colors.primary}
	/>
    <DataList color={colors.primary}>
        <SongsGrid bind:activeSong color={colors.primary} tileColor={colors.secondary} />
    </DataList>
</main>

<SongDetails
	{activeSong}
	showPace={false}
	emptyTitle="Musik beim Laufen"
	emptyMessage="Bewege die Maus über einen Song, um seine Durchschnittswerte zu sehen."
	ariaLabel="Durchschnittswerte des Songs"
/>

<style>
	main {
		background-color: var(--page-primary);

        display: flex;
        flex-direction: row;

        width: 100%;
	}

</style>
