<script>
	import favicon from '#lib/assets/favicon.svg';
    import '../app.css'
	import { beforeNavigate } from '$app/navigation';
	import { stopPreview } from '#lib/preview.svelte.ts';

	let { children } = $props();

	// A song preview doesn't follow to the next page.
	beforeNavigate(stopPreview);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
