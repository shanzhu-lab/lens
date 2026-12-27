<script lang="ts">
	import { markNear, type Mark } from './marks';
	import { whole, type Point, type View } from './view';
	import Zoomable from './Zoomable.svelte';

	interface Props {
		picture: ImageBitmap;
		marks: Mark[];
		/** The place of the word in the focus. */
		focused: number | undefined;
		onword: (place: number) => void;
	}
	let { picture, marks, focused, onword }: Props = $props();

	const REACH = 24;

	let view = $derived<View>(whole(picture));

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

<Zoomable size={picture} {view} onview={(next) => (view = next)} ontap={tap}>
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
</style>
