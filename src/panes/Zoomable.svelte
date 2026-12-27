<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onTrackpad } from './trackpad';
	import { enlarge, move, place, type Placement, type Point, type Size, type View } from './view';

	interface Props {
		/** The size of what is looked at, in its own pixels. */
		size: Size;
		view: View;
		/** The size of the pane, which is measured here. */
		pane?: Size;
		onview: (view: View) => void;
		/** Takes a tap that moved nothing, with its place in the pixels of what is looked at and their scale. */
		ontap?: (event: MouseEvent, at: Point, scale: number) => void;
		children: Snippet<[Placement]>;
	}
	let { size, view, pane = $bindable({ width: 1, height: 1 }), onview, ontap, children }: Props = $props();

	const STILL = 8;

	const placement = $derived(place(view, size, pane));

	const fingers = new Map<number, Point>();
	let travelled = 0;
	let element: HTMLElement;

	function pointOf({ clientX, clientY }: { clientX: number; clientY: number }): Point {
		const { left, top } = element.getBoundingClientRect();
		return { x: clientX - left, y: clientY - top };
	}

	function press(event: PointerEvent): void {
		if (event.button !== 0) return;
		if (fingers.size === 0) travelled = 0;
		if (fingers.size < 2) fingers.set(event.pointerId, pointOf(event));
	}

	function drag(event: PointerEvent): void {
		if (event.buttons === 0) release(event);
		const from = fingers.get(event.pointerId);
		if (!from) return;
		const to = pointOf(event);
		travelled += Math.hypot(to.x - from.x, to.y - from.y);
		if (travelled < STILL && fingers.size === 1) return;
		element.setPointerCapture(event.pointerId);
		const before = [...fingers.values()];
		fingers.set(event.pointerId, to);
		onview(move(view, size, pane, before, [...fingers.values()]));
	}

	function release(event: PointerEvent): void {
		fingers.delete(event.pointerId);
	}

	function tap(event: MouseEvent): void {
		if (travelled >= STILL) return;
		const { x, y } = pointOf(event);
		const { scale, left, top } = placement;
		ontap?.(event, { x: (x - left) / scale, y: (y - top) / scale }, scale);
	}

	function followTrackpad(target: HTMLElement): () => void {
		return onTrackpad(target, {
			pinch(event, factor) {
				if (fingers.size === 0) onview(enlarge(view, size, pane, pointOf(event), factor));
			},
			scroll(across, down) {
				onview(move(view, size, pane, [{ x: across, y: down }], [{ x: 0, y: 0 }]));
			}
		});
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="pane"
	bind:this={element}
	{@attach followTrackpad}
	bind:clientWidth={() => pane.width, (width) => (pane = { ...pane, width })}
	bind:clientHeight={() => pane.height, (height) => (pane = { ...pane, height })}
	onpointerdown={press}
	onpointermove={drag}
	onpointerup={release}
	onpointercancel={release}
	onclick={tap}
>
	{@render children(placement)}
</div>

<style>
	.pane {
		position: absolute;
		inset: 0;
		overflow: hidden;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
</style>
