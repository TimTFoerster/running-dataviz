/**
 * Only one item on a page can be click-selected at a time. Each diagram that supports
 * selection gets an owner token from `createSelectionOwner`, claims the selection when the
 * user selects something, and clears its own selection when another diagram claims it.
 */
const selection = $state<{ owner: symbol | null }>({ owner: null });

export function createSelectionOwner(name: string) {
	const token = Symbol(name);
	return {
		/** Call when this diagram selects an item. */
		claim() {
			selection.owner = token;
		},
		/** Call when this diagram deselects its item. */
		release() {
			if (selection.owner === token) selection.owner = null;
		},
		/** Whether another diagram has selected something since. Reactive. */
		get isOutbid() {
			return selection.owner !== null && selection.owner !== token;
		}
	};
}
