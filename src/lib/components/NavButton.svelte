<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	/**
	 * `children` (e.g. the logo) replaces the text label and is shown centered.
	 * @type {{ href: string; label?: string; color: string; children?: import('svelte').Snippet }}
	 */
	let { href, label = '', color, children } = $props();
	let collapsing = $state(false);

	let active = $derived(page.url.pathname === href || page.url.pathname.startsWith(`${href}/`));

	/** @param {MouseEvent} event */
	function handleClick(event) {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return;
		}

		event.preventDefault();
		if (collapsing) return;

		collapsing = true;
		const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 100;
		setTimeout(() => goto(href), delay);
	}
</script>

<a {href} onclick={handleClick}>
	<div class="nav-btn" class:active class:collapsing style:--btn-color={color}>
		{#if children}
			<span class="icon">{@render children()}</span>
		{:else}
			<span>{label}</span>
		{/if}
	</div>
</a>

<style>
	a {
		text-decoration: none;
		color: var(--light);
		height: 100%;
	}

	a:hover {
		text-decoration: none;
		color: var(--light);
	}

	.nav-btn {
		background-color: var(--btn-color);
		color: var(--light);

		height: 100%;
		display: flex;
		justify-content: start;
		align-items: end;
		padding: 0.5rem 1rem 0.5rem 0.5rem;

		border-right: 0px solid var(--light);
		transition: border-right-width 100ms ease-in-out;
	}

	/* An icon stays put on hover: the bar is drawn over it (inset shadow) instead of taking space. */
	.nav-btn:has(.icon) {
		justify-content: center;
		align-items: center;
		padding: 1rem;
		border-right: none;
		transition: box-shadow 100ms ease-in-out;
	}

	.nav-btn:has(.icon):not(.active):hover {
		box-shadow: inset -0.75rem 0 0 var(--light);
	}

	.nav-btn:has(.icon):not(.active):hover.collapsing {
		box-shadow: none;
	}

	.icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
	}

	.nav-btn:not(.active):hover {
		border-right-width: 0.75rem;
	}

	.nav-btn:not(.active):hover.collapsing {
		border-right-width: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.nav-btn {
			transition-duration: 0ms;
		}
	}
</style>
