<script>
	import { PAGE_COLORS, COLOR_VARS } from '#lib/constants.js';
	import NavButton from './NavButton.svelte';
	import logo from '#lib/assets/logo.svg';
	const navItems = [
		{ id: 'olympiapark', label: 'Training im Olympiapark' },
		{ id: 'urlaub', label: 'Training im Urlaub' },
		{ id: 'halbmarathon', label: 'Halbmarathon' },
		{ id: 'projekt', label: 'Über das Projekt' },
		{ id: 'kontakt', label: 'Kontakt' }
	];
	let { navCount = navItems.length + 1 } = $props();
</script>

<nav style:--nav-count={navCount}>
	<div class="logo-container">
		<img class="logo" src={logo} alt="logo" />
	</div>
	{#each navItems as item (item.id)}
		<NavButton href={`/${item.id}`} label={item.label} color={PAGE_COLORS[item.id].primary} />
	{/each}
</nav>

<style>
	nav {
		display: grid;
		grid-template-columns: repeat(var(--nav-count), 1fr);
		grid-template-rows: minmax(0, 1fr);
		height: 100%;
	}

	.logo-container {
		background-color: var(--violet);
		color: var(--light);
		height: 100%;
		padding: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.logo {
		width: 100%;
		height: auto;
	}

	@supports (animation-timeline: scroll()) {
		.logo {
			animation: shrink-logo linear both;
			animation-timeline: scroll(root block);
			animation-range: 0 100px;
		}
	}

	@keyframes shrink-logo {
		to {
			transform: scale(0.5);
		}
	}
</style>
