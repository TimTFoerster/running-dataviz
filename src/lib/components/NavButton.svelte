<script>
    import { page } from "$app/state";
    let { href, label, color } = $props();

	let active = $derived(
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`)
	);
</script>

<a {href}>
    <div class="nav-btn" class:active style:--btn-color={color}>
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
        transition: border-bottom-width 150ms;
    }
    
    .nav-btn:hover {
        border-bottom-width: 8px;
    }

    .active {
        border-bottom: 2px solid var(--light);
    }
</style>