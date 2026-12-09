<script lang="ts">
    let {
        title = 'Titel',
        titleAside = '',
        description = ''
    }: { title: string; titleAside?: string; description?: string } = $props();
</script>

<header class="diagram-heading">
    <div class="diagram-title">
        <h2>{title}</h2>
        <p class="title-aside">{titleAside}</p>
    </div>
    <p>{description}</p>
</header>

<style>
    .diagram-heading {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }

    .diagram-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
    }

    .diagram-heading h2 {
        margin: 0;
        font-size: 2rem;
    }

    .title-aside {
        margin-top: 0.25rem;
        font-size: 1rem;
        white-space: nowrap;
    }
</style>