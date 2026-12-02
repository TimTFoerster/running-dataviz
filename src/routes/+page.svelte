<script>
    import Header from "#lib/components/Header.svelte";
    import DataHeader from "#lib/components/DataHeader.svelte";
    import { COLOR_VARS } from "#lib/constants.js";
	import DataGrid from "#lib/components/DataGrid.svelte";
    import Footer from "#lib/components/Footer.svelte";
</script>

<header>
    <Header />
</header>

<aside class="aside-left">
    Alle Läufe, die ich im Rahmen des Trainings im Olympiapark gemacht habe.
    Bewege die Maus auf einen Lauf für mehr Infos.
</aside>

<main>
    <DataHeader
    title="Meine kleine Olympiade"
    subtitles={[
        "Haupttrainingsort",
        "im und um den Olympiapark München"
        ]}
    color={COLOR_VARS.blue}/>
    <DataGrid />
</main>

<Footer />

<aside class="aside-right">
    Hier Song-Liste
</aside>

<style>
    main {
        background-color: var(--blue);
    }
</style>