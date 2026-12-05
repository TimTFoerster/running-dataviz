<script>
	import { PAGE_COLORS } from '#lib/constants.js';
	import NavButton from './NavButton.svelte';
	import logo from '#lib/assets/logo.svg';
	import Footer from './Footer.svelte';

	const navItems = [
		{ id: 'olympiapark', label: 'Training im Olympiapark' },
		{ id: 'halbmarathon', label: 'Halbmarathon' },
		{ id: 'insights', label: 'Erkenntnisse' },
		{ id: 'musik', label: 'Musik' },
		{ id: 'kontakt', label: 'Kontakt & Infos' }
	];
	let { navCount = navItems.length + 1 } = $props();
</script>

<nav style:--nav-count={navCount}>
	<a href={`/${navItems[0].id}`} class="logo-container">
		<img class="logo header-item" src={logo} alt="logo" />
    </a>
	{#each navItems as item (item.id)}
    <div>
		<NavButton href={`/${item.id}`} label={item.label} color={PAGE_COLORS[item.id].primary} />
    </div>
	{/each}
    <div>
        <Footer>
            <!-- <span>inspiriert von olympia 1972 (otl aicher)</span> -->
            <span>&copy; timfoerster</span>
        </Footer>
    </div>
</nav>

<style>
	nav {
        display: flex;
        flex-direction: column;

        height: 100vh;
	}

    nav > * {
        height: var(--navitem-size);
		width: var(--navitem-size);
    }

    /* nav > *:not(.active):hover {
        filter: brightness(0.9);
    } */

    nav > div:last-child {
        flex: 1;
        min-height: 0;
    }

    a {
		text-decoration: none;
		color: var(--light);
	}

	a:hover {
		text-decoration: none;
		color: var(--light);
	}

	.logo-container {
		background-color: var(--violet);
		color: var(--light);
		
		padding: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.logo {
		width: 100%;
		height: auto;
		transform: scale(0.5);
	}
</style>
