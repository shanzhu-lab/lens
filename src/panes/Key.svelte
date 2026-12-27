<script lang="ts">
	import { keepDrawn } from './dough';
	import { shapes, type IconName } from './Icon.svelte';

	let { name }: { name: IconName } = $props();
</script>

<canvas {@attach keepDrawn({ icon: shapes[name] })} aria-hidden="true"></canvas>

<style>
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
