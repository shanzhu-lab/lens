<!--
	@component
	An arrow of the tutorial, as if drawn by hand.
-->
<script lang="ts" module>
	const shapes = {
		down: ['M17 3C13 11 14 19 17 28', 'M9 20L17 29L23 19'],
		right: ['M3 19C11 13 19 13 28 16', 'M20 8L29 16L19 23'],
		downRight: ['M5 3C5 16 12 23 26 26', 'M17 29L27 26L21 17'],
		downLeft: ['M27 3C27 16 20 23 6 26', 'M15 29L5 26L11 17'],
		leftAndDown: ['M28 5C10 4 3 16 15 27', 'M5 25L15 27L12 17']
	};
</script>

<script lang="ts">
	let { shape }: { shape: keyof typeof shapes } = $props();
</script>

<svg viewBox="0 0 32 32" aria-hidden="true">
	{#each shapes[shape] as line (line)}<path d={line} />{/each}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		overflow: visible;
	}
	path {
		fill: none;
		stroke: var(--pick);
		stroke-width: 3.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
