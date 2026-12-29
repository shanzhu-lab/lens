<script lang="ts" generics="Shown">
	import { tick, untrack, type Snippet } from 'svelte';
	import { hole } from './Frame.svelte';
	import { onSwipe } from './swipe';

	interface Props {
		/** What is on show, or undefined to keep the shutter closed. It closes before anything else is shown. */
		show: Shown | undefined;
		/** The address of the picture of the shutter. It changes while the shutter is open. */
		painted: string;
		/** What the picture says, if it says anything. */
		says?: string | undefined;
		/** Goes to what was looked at before, on a swipe to the right. */
		onback: () => void;
		/** Goes to what was looked at after, once gone back, on a swipe to the left. */
		onforward: () => void;
		children: Snippet<[Shown]>;
	}
	let { show, painted, says, onback, onforward, children }: Props = $props();

	let shown = $state.raw<Shown>();
	let picture = $state(untrack(() => painted));
	let closed = $state(true);
	let curtain: HTMLElement;

	$effect(() => {
		const [next, painting] = [show, painted];
		const change = new AbortController();
		untrack(() => void turnTo(next, painting, change.signal));
		return () => change.abort();
	});

	/** Closes or opens the shutter, and waits until it has moved. */
	async function move(down: boolean): Promise<void> {
		closed = down;
		await tick();
		await Promise.allSettled(curtain.getAnimations().map(({ finished }) => finished));
	}

	async function turnTo(next: Shown | undefined, painting: string, signal: AbortSignal): Promise<void> {
		if (closed && next === undefined && painting !== picture) {
			await move(false);
			if (signal.aborted) return;
		}
		if (!closed) picture = painting;
		if (next !== shown) {
			await move(true);
			if (signal.aborted) return;
			shown = next;
			await tick();
			if (signal.aborted) return;
		}
		closed = next === undefined;
	}

	function followSwipes(shop: HTMLElement): () => void {
		return onSwipe(shop, { left: () => onforward(), right: () => onback() });
	}
</script>

<div class="shop" {...hole} {@attach followSwipes}>
	{#if shown !== undefined}
		{#key shown}<div class="goods">{@render children(shown)}</div>{/key}
	{/if}
	<div
		class={['curtain', { closed }]}
		bind:this={curtain}
		style:--painted="url({picture})"
		role="img"
		aria-label={says}
		aria-hidden={!closed || !says}
	></div>
</div>

<style>
	.shop {
		container-type: size;
		position: relative;
		flex: 1;
		min-height: 0;
		border-radius: 1.6rem;
		background: var(--surface);
		overflow: hidden;
		touch-action: pan-y;
	}
	.goods {
		height: 100%;
		padding: var(--goods-padding, var(--goods-block) var(--goods-inline));
		font-size: var(--text-size);
		overflow-y: auto;
		overscroll-behavior: contain;
		touch-action: pan-y;
	}
	.curtain {
		--fall: linear(
			0,
			0.045 8.5%,
			0.122 16.9%,
			0.233 25.4%,
			0.376 33.9%,
			0.551 42.4%,
			0.759 50.8%,
			1 59.3%,
			0.96 64.7%,
			0.935 70%,
			0.927 75.3%,
			0.935 80.7%,
			0.96 86%,
			1 91.4%,
			0.995 95.7%,
			1
		);
		--haul: linear(
			0,
			0.048 4.3%,
			0.083 8.5%,
			0.103 12.8%,
			0.11 17%,
			0.104 20.3%,
			0.091 23.7%,
			0.085 27%,
			0.103 32.1%,
			0.147 37.2%,
			0.213 42.3%,
			0.294 47.3%,
			0.388 52.4%,
			0.488 57.5%,
			0.591 62.6%,
			0.693 67.7%,
			0.789 72.8%,
			0.875 77.8%,
			0.947 82.9%,
			1 88%,
			0.984 91%,
			0.978 94%,
			0.984 97%,
			1
		);
		--piece: min(100cqw / 292, 100cqh / 284);
		position: absolute;
		inset: 0;
		background: var(--painted) center / max(100cqw, 100cqh, 480 * var(--piece));
		box-shadow: 0 5px 9px rgb(20 8 45 / 0.45);
		translate: 0 -104%;
		transition: translate 410ms var(--haul);
	}
	.closed {
		translate: 0 0;
		transition: translate 280ms var(--fall);
	}
	@media (prefers-color-scheme: dark) {
		.curtain {
			filter: brightness(0.72);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.curtain {
			transition: none;
		}
	}
</style>
