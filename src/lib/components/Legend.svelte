<script lang="ts">
	type LegendItemType = 'dot' | 'line' | 'icon';

	interface LegendItem {
		color: string;
		text: string;
		type: LegendItemType;
	}

	let {
		title = 'Legende',
		legendItems,
		layout = 'row'
	}: {
		title?: string;
		legendItems: readonly LegendItem[];
		/** `row`: title and items side by side; `column`: stacked, e.g. in a narrow text column. */
		layout?: 'row' | 'column';
	} = $props();
</script>

<section class="legend-section" class:column={layout === 'column'}>
	<h3>{title}</h3>
	<ul class="legend">
		{#each legendItems as item (item.text)}
			<li>
				{#if item.type === 'dot'}
					<span class="legend-mark dot" style:--mark-color={item.color} aria-hidden="true"></span>
				{:else if item.type === 'line'}
					<span class="legend-mark line" style:--mark-color={item.color} aria-hidden="true"></span>
				{:else}
					<span class="legend-mark icon" style:--mark-color={item.color} aria-hidden="true"></span>
				{/if}
				<span>{item.text}</span>
			</li>
		{/each}
	</ul>
</section>

<style>
	.legend-section {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: baseline;
		font-size: 1rem;
        margin-top: 1rem;
	}

	.legend-section.column,
	.legend-section.column .legend {
		flex-direction: column;
		gap: 0.5rem;
	}

	h3 {
		font-weight: 400;
	}

	.legend {
		display: flex;
		flex-direction: row;
		gap: 1.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.legend-mark {
		flex: 0 0 auto;
		color: var(--mark-color);
	}

	.dot {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		background: var(--mark-color);
	}

	.line {
		width: 0.9rem;
		height: 2px;
		background: var(--mark-color);
	}

	.icon {
		width: 0.55rem;
		height: 0.55rem;
		margin: 0 0.1rem;
		transform: rotate(45deg);
		border: 2px solid var(--mark-color);
	}
</style>
