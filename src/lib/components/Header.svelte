<script>
	import { PAGE_COLORS, PAGES } from '#lib/constants.js';
	import NavButton from './NavButton.svelte';
	import Footer from './Footer.svelte';
	import logo from '#lib/assets/logo.svg';

	const navItems = PAGES;
	let { navCount = navItems.length + 1 } = $props();
</script>

<nav class="site-navigation" style:--nav-count={navCount}>
	<div>
		<NavButton href="/" label="Meine kleine Olympiade" color={PAGE_COLORS.index.primary} />
	</div>
	{#each navItems as item (item.id)}
    <div>
		<NavButton href={`/${item.id}`} label={item.label} color={PAGE_COLORS[item.id].primary} />
    </div>
	{/each}
    <div>
        <Footer>
            <!-- <span>inspiriert von olympia 1972 (otl aicher)</span> -->
            <span class="logo" style:--logo-url={`url("${logo}")`} aria-hidden="true"></span>
            <span>&copy; timfoerster</span>
        </Footer>
    </div>
</nav>

<style>
	/* The logo is white: drawn as a mask in the text color, so it shows on the light footer. */
	.logo {
		display: block;
		width: 3rem;
		aspect-ratio: 425 / 353;
		background: currentColor;
		mask: var(--logo-url) center / contain no-repeat;
	}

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
</style>
