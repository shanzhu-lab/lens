<script module lang="ts">
	import type { Pen } from './fingers';
	import type { Point } from './view';

	/** A pen that draws on what is looked at. */
	export interface ScaledPen extends Pick<Pen, 'lift' | 'drop'> {
		/** Takes the line so far, in the pixels of what is looked at, and their scale. */
		draw: (line: Point[], scale: number) => void;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onFingers, pointIn } from './fingers';
	import { onTrackpad } from './trackpad';
	import { enlarge, move, place, type Placement, type Size, type View } from './view';

	interface Props {
		/** The size of what is looked at, in its own pixels. */
		size: Size;
		view: View;
		/** The size of the pane, which is measured here. */
		pane?: Size;
		onview: (view: View) => void;
		/** Takes a tap that moved nothing, with its place in the pixels of what is looked at and their scale. */
		ontap?: (event: MouseEvent, at: Point, scale: number) => void;
		/** What to draw with. Without it, one finger moves what is looked at. */
		pen?: ScaledPen;
		children: Snippet<[Placement]>;
	}
	let { size, view, pane = $bindable({ width: 1, height: 1 }), onview, ontap, pen, children }: Props = $props();

	const placement = $derived(place(view, size, pane));

	function lookedAt({ x, y }: Point): Point {
		const { scale, left, top } = placement;
		return { x: (x - left) / scale, y: (y - top) / scale };
	}

	function followFingers(target: HTMLElement): () => void {
		return onFingers(target, {
			pen: pen && { ...pen, draw: (line) => pen.draw(line.map(lookedAt), placement.scale) },
			move: (before, after) => onview(move(view, size, pane, before, after)),
			tap: (event, at) => ontap?.(event, lookedAt(at), placement.scale)
		});
	}

	function followTrackpad(target: HTMLElement): () => void {
		return onTrackpad(target, {
			pinch: (at, factor) => onview(enlarge(view, size, pane, pointIn(target, at), factor)),
			scroll: (across, down) => onview(move(view, size, pane, [{ x: across, y: down }], [{ x: 0, y: 0 }]))
		});
	}
</script>

<div
	class="pane"
	{@attach followFingers}
	{@attach followTrackpad}
	bind:clientWidth={() => pane.width, (width) => (pane = { ...pane, width })}
	bind:clientHeight={() => pane.height, (height) => (pane = { ...pane, height })}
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
