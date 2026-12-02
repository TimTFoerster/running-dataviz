<!-- src/routes/olympiapark/+page.svelte -->
<script lang="ts">
	import RunTile from './RunTile.svelte';

	const svgModules = import.meta.glob('#lib/assets/runs/*.svg', {
		eager: true,
		query: '?raw',
		import: 'default'
	}) as Record<string, string>;

	const runs = Object.entries(svgModules)
		.sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
		.map(([path, svg]) => {
			const id = path.split('/').pop()?.replace('.svg', '') ?? '';
			return {
				id,
				svg
				// Later: ...telemetryById[id]
			};
		});
</script>

<section class="runs-grid">
	{#each runs as run (run.id)}
		<RunTile {run} />
	{/each}
</section>

<style>
	.runs-grid {
		display: grid;
		grid-template-columns: repeat(4, var(--item-size));
		gap: var(--grid-gap);
		padding: 0 var(--grid-padding-x) var(--grid-padding-y);
		background-color: var(--blue);
		transform: translateY(var(--scroll-compensation));
		margin-bottom: var(--scroll-compensation);
	}
</style>
