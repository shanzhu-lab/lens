<!--
	@component
	The ball of dough that is a round button, with the picture of what the button does.
-->
<script lang="ts" module>
	import camera from './art/camera.webp?inline';
	import clear from './art/clear.webp?inline';
	import library from './art/library.webp?inline';
	import shoot from './art/shoot.webp?inline';
	import text from './art/text.webp?inline';

	const pictures = { camera, clear, library, shoot, text };
</script>

<script lang="ts">
	let { name }: { name: keyof typeof pictures } = $props();
</script>

<img src={pictures[name]} alt="" decoding="sync" draggable="false" />

<style>
	img {
		display: block;
		width: 100%;
		height: 100%;
		-webkit-user-drag: none;
		-webkit-touch-callout: none;
	}
</style>
