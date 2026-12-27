<script lang="ts" module>
	/** Marks an element that shows through a hole in the frame. */
	export const hole = { 'data-hole': '' };
</script>

<script lang="ts">
	import { drawDough } from './dough';

	/** Draws the frame again whenever a hole has another place or size. */
	function keepAround(canvas: HTMLCanvasElement): () => void {
		const holes = [...canvas.parentElement!.querySelectorAll('[data-hole]')];
		const observer = new ResizeObserver(() => {
			const { left, top } = canvas.getBoundingClientRect();
			const rects = holes.map((element) => element.getBoundingClientRect());
			drawDough(canvas, {
				holes: rects.map(({ x, y, width, height }) => ({ x: x - left, y: y - top, width, height }))
			});
		});
		for (const element of [canvas, ...holes]) observer.observe(element);
		return () => observer.disconnect();
	}
</script>

<canvas {@attach keepAround} aria-hidden="true"></canvas>

<style>
	canvas {
		position: absolute;
		z-index: 1;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
