<script lang="ts">
	import type { Piece } from '../ocr';
	import { markNear, type Mark } from './marks';
	import { textUnder } from './paint';
	import { whole, type Point, type View } from './view';
	import Zoomable, { type ScaledPen } from './Zoomable.svelte';

	interface Props {
		picture: ImageBitmap;
		/** The text read in the picture. */
		pieces: Piece[];
		marks: Mark[];
		/** The place of the word in the focus. */
		focused: number | undefined;
		/** The line painted over the characters in the focus. */
		line: Point[] | undefined;
		/** Whether the picture stays as large as it is. */
		still?: boolean;
		onword: (place: number) => void;
		/** Takes the text under the line with every change of it, and undefined if the line is given up. */
		onpaint: (text: string | undefined) => void;
		/** Takes the text under the line, and the line, once it is finished. */
		onpainted: (text: string, line: Point[]) => void;
	}
	let { picture, pieces, marks, focused, line, still = false, onword, onpaint, onpainted }: Props = $props();

	const REACH = 24;

	let view = $derived<View>(whole(picture));
	let unfinished = $state.raw<{ text: string; line: Point[] }>();

	const drawn = $derived(unfinished?.line ?? line);

	const pen: ScaledPen = {
		draw(line, scale) {
			const text = textUnder(pieces, line, scale);
			unfinished = { text, line };
			onpaint(text);
		},
		lift() {
			if (unfinished) onpainted(unfinished.text, unfinished.line);
			unfinished = undefined;
		},
		drop() {
			unfinished = undefined;
			onpaint(undefined);
		}
	};

	function look(next: View): void {
		if (!still) view = next;
	}

	function draw(canvas: HTMLCanvasElement): void {
		canvas.width = picture.width;
		canvas.height = picture.height;
		canvas.getContext('2d')!.drawImage(picture, 0, 0);
	}

	function tap(event: MouseEvent, at: Point, scale: number): void {
		const marked = event.detail === 0 ? (event.target as HTMLElement).dataset['place'] : undefined;
		const found = marked === undefined ? markNear(marks, at, REACH / scale) : Number(marked);
		if (found !== undefined) onword(found);
	}
</script>

<Zoomable size={picture} {view} onview={look} ontap={tap} {pen}>
	{#snippet children(placement)}
		<div
			class="picture"
			style:width="{picture.width}px"
			style:height="{picture.height}px"
			style:transform="translate({placement.left}px, {placement.top}px) scale({placement.scale})"
			style:--pixel="{1 / placement.scale}px"
		>
			{#key picture}<canvas {@attach draw}></canvas>{/key}
			{#each marks as { text, box }, place (place)}
				<button
					class={{ focused: place === focused }}
					data-place={place}
					aria-label={text}
					style:left="{box.x}px"
					style:top="{box.y}px"
					style:width="{box.width}px"
					style:height="{box.height}px"
				></button>
			{/each}
			{#if drawn}
				<svg width={picture.width} height={picture.height} aria-hidden="true">
					<polyline points={drawn.map(({ x, y }) => `${x},${y}`).join(' ')} />
				</svg>
			{/if}
		</div>
	{/snippet}
</Zoomable>

<style>
	.picture {
		position: absolute;
		transform-origin: 0 0;
	}
	canvas {
		display: block;
	}
	button {
		position: absolute;
		border-radius: calc(5 * var(--pixel));
		background: rgb(251 241 222 / 0.1);
		box-shadow: 0 0 0 calc(2.5 * var(--pixel)) rgb(40 20 80 / 0.45);
		outline: calc(1.5 * var(--pixel)) solid rgb(251 241 222 / 0.9);
	}
	.focused {
		z-index: 1;
		background: rgb(169 194 103 / 0.16);
		box-shadow: 0 0 0 calc(5 * var(--pixel)) var(--rind);
		outline: calc(3 * var(--pixel)) solid var(--pick);
	}
	svg {
		position: absolute;
		inset: 0;
		z-index: 2;
		overflow: visible;
		pointer-events: none;
	}
	polyline {
		fill: none;
		stroke: var(--pick);
		stroke-width: calc(14 * var(--pixel));
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.6;
	}
</style>
