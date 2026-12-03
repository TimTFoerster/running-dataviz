<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	let { href, label, color } = $props();
	let collapsing = $state(false);

	let active = $derived(page.url.pathname === href || page.url.pathname.startsWith(`${href}/`));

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
		<span>{label}</span>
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
		padding: 8px;

		border-bottom: 0px solid var(--light);
		transition: border-bottom-width 100ms ease-in-out;
	}

	.nav-btn:not(.active):hover {
		border-bottom-width: 1rem;
	}

	.nav-btn:not(.active):hover.collapsing {
		border-bottom-width: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.nav-btn {
			transition-duration: 0ms;
		}
	}
</style>
