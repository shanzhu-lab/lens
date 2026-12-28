<!--
	@component
	The live image. The camera is on from when this is mounted until it is destroyed.
	It starts with the whole image in view.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Camera } from '../camera';
	import { shown, whole, type Size, type View } from './view';
	import Zoomable from './Zoomable.svelte';

	interface Props {
		/** Takes why there is no live image. */
		onproblem: (message: string) => void;
	}
	let { onproblem }: Props = $props();

	let video: HTMLVideoElement;
	let camera = $state.raw<Camera>();
	let size = $state.raw<Size>({ width: 1, height: 1 });
	let pane = $state.raw<Size>({ width: 1, height: 1 });
	let view = $derived<View>(whole(size));

	onMount(() => {
		const using = new AbortController();
		void open(using.signal);
		return () => using.abort();
	});

	async function open(signal: AbortSignal): Promise<void> {
		try {
			camera = await Camera.open(video, signal);
			measure();
		} catch (error) {
			if (!signal.aborted) onproblem(error instanceof Error ? error.message : String(error));
		}
	}

	function measure(): void {
		if (camera) size = camera.resolution;
	}

	/** Whether there is a live image to take a picture of. */
	export function isOpen(): boolean {
		return camera !== undefined;
	}

	/** What is shown of the live image, as a picture. */
	export async function shoot(): Promise<ImageBitmap> {
		if (!camera) throw new Error('The camera is not open');
		return camera.shoot(shown(view, size, pane));
	}
</script>

<Zoomable {size} {view} bind:pane onview={(next) => (view = next)}>
	{#snippet children({ scale, left, top })}
		<video
			bind:this={video}
			onresize={measure}
			muted
			playsinline
			style:left="{left}px"
			style:top="{top}px"
			style:width="{size.width * scale}px"
			style:height="{size.height * scale}px"
		></video>
	{/snippet}
</Zoomable>

<style>
	video {
		position: absolute;
		max-width: none;
	}
</style>
