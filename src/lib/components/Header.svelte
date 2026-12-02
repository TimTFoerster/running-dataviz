<script>
	import { COLOR_VARS } from '#lib/constants.js';
	import NavButton from './NavButton.svelte';
	import logo from '#lib/assets/logo.svg';
	const navItems = [
		{ id: 'olympiapark', label: 'Training im\nOlympiapark', color: COLOR_VARS.blue },
		{ id: 'urlaub', label: 'Training im\nUrlaub', color: COLOR_VARS.green },
		{ id: 'halbmarathon', label: 'Halb-\nmarathon', color: COLOR_VARS.yellow },
		{ id: 'projekt', label: 'Über das\nProjekt', color: COLOR_VARS.orange },
		{ id: 'kontakt', label: 'Kontakt', color: COLOR_VARS.silver }
	];
	let { navCount = navItems.length + 1 } = $props();
</script>

<nav style:--nav-count={navCount}>
	<div class="logo-container">
		<img class="logo" src={logo} alt="logo" />
	</div>
	{#each navItems as item (item.id)}
		<NavButton href={item.id} label={item.label} color={item.color} />
	{/each}
</nav>

<style>
	nav {
		display: grid;
		grid-template-columns: repeat(var(--nav-count), 1fr);
	}

	.logo-container {
		background-color: var(--violet);
		color: var(--light);
		aspect-ratio: 1 / 1;
		padding: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.logo {
		width: 100%;
		height: auto;
	}
</style>
