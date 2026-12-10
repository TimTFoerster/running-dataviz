<script>
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';
	import NavButton from './NavButton.svelte';
	import logo from '#lib/assets/logo.svg';
	import Footer from './Footer.svelte';

	const navItems = PAGES;
	let { navCount = navItems.length + 1 } = $props();
</script>

<nav class="site-navigation" style:--nav-count={navCount}>
	<div>
		<NavButton href="/" color={PAGE_COLORS.index.primary}>
			<img class="logo header-item" src={logo} alt="Startseite" />
		</NavButton>
	</div>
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

	/* Fixed size, so the hover bar doesn't squeeze it. */
	.logo {
		width: calc((var(--navitem-size) - 2rem) * 0.75);
		height: auto;
	}
</style>
