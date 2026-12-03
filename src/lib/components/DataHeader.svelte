<script>
    import olyTracks from '#lib/assets/oly-tracks.png';
    let { title, subtitles, color } = $props();
</script>

<div class="container" style:--bg-color={color}>
    <div class="title-subtitle">
        <h1 class="title">{title}</h1>
        <div class="subtitles">
            <span>{subtitles[0]}</span>
            <span>{subtitles[1]}</span>
        </div>
    </div>
    <img class="map" src={olyTracks} alt="Karte aller Läufe">
</div>

<style>
    .container {
        background-color: var(--bg-color);
        color: var(--light);
        padding: 1.5rem 3rem;
        display: flex;
        flex-direction: row;
        justify-content: space-between;

        position: sticky;
        top: var(--header-current-height);
        z-index: 1;
    }

    .title-subtitle {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
    }

    .title {
        max-width: calc(var(--item-size) * 3);
    }

    .subtitles {
        display: grid;
        grid-template-columns: var(--item-size) var(--item-size);
        gap: var(--grid-gap);
        align-items: start;
    }

    .map {
        height: calc(var(--item-size) * 1.75);
    }
</style>