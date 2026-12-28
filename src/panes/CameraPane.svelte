<script lang="ts">
	import { flushSync } from 'svelte';
	import { openPicture } from '../camera';
	import type { Piece } from '../ocr';
	import type { Sentence } from './bands';
	import { hole } from './Frame.svelte';
	import Key from './Key.svelte';
	import LiveView from './LiveView.svelte';
	import type { Mark } from './marks';
	import PictureView from './PictureView.svelte';
	import { squish } from './squish';
	import TextView from './TextView.svelte';
	import TutorialView from './TutorialView.svelte';
	import type { Point } from './view';
	import type { Run } from './writing';

	interface Props {
		/** The picture that is read, or undefined to show the live image. */
		picture: ImageBitmap | undefined;
		/** Whether the picture is the one to try in the tutorial. */
		tutorial: boolean;
		/** The text read in the picture. */
		pieces: Piece[];
		marks: Mark[];
		/** The text to write in, which is shown in place of the picture or the live image, or undefined to show those. */
		text: string | undefined;
		/** What to tell the user about the picture or text, if anything. */
		message: string | undefined;
		/** How far loading is or why it failed, or undefined once everything is loaded. */
		loading: string | undefined;
		focused: number | undefined;
		/** The line painted over the characters in the focus. */
		line: Point[] | undefined;
		/** The characters of the text in the focus. */
		run: Run | undefined;
		/** Splits a sentence into words and finds the parts they play, or undefined until the dictionaries are loaded. */
		read: ((sentence: string) => Sentence) | undefined;
		onpicture: (picture: ImageBitmap) => void;
		/** Asks for the text to write in. */
		onwrite: () => void;
		/** Takes the text with every change of it. */
		ontext: (text: string) => void;
		/** Goes from the text to the picture it is of, or else to the live image. */
		onleave: () => void;
		onword: (place: number) => void;
		/** Takes the characters a finger is dragged over with every change of them, and undefined if they are given up. */
		onpaint: (text: string | undefined) => void;
		/** Takes the characters a finger was dragged over, and either its line over the picture or their place in the text. */
		onpainted: (text: string, where: { line: Point[] } | { run: Run }) => void;
	}
	let {
		picture,
		tutorial,
		pieces,
		marks,
		text,
		message,
		loading,
		focused,
		line,
		run,
		read,
		onpicture,
		onwrite,
		ontext,
		onleave,
		onword,
		onpaint,
		onpainted
	}: Props = $props();

	let liveView = $state<LiveView>();
	let textView = $state<TextView>();
	let unavailable = $state<string>();
	let problem = $state<string>();

	const live = $derived(!picture && text === undefined);
	const filming = $derived(live && !unavailable);
	const note = $derived(
		problem ?? message ?? (run || marks.length ? undefined : loading) ?? (live ? unavailable : undefined)
	);

	/** Whether there is a live image, which can be zoomed. */
	export function isFilming(): boolean {
		return liveView?.isOpen() ?? false;
	}

	async function take(shot: () => Promise<ImageBitmap>): Promise<void> {
		problem = undefined;
		try {
			onpicture(await shot());
		} catch (error) {
			problem = `No picture: ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	async function openFile(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
		const input = event.currentTarget;
		const [file] = input.files ?? [];
		if (file) await take(() => openPicture(file));
		input.value = '';
	}

	function look(): void {
		problem = undefined;
		unavailable = undefined;
		onleave();
	}

	function change(text: string): void {
		problem = undefined;
		ontext(text);
	}

	function write(): void {
		problem = undefined;
		const shown = text !== undefined;
		if (!shown) onwrite();
		flushSync();
		if (shown || text === '') textView!.write();
	}
</script>

{#snippet view(picture: ImageBitmap)}
	<PictureView
		{picture}
		{pieces}
		{marks}
		{focused}
		{line}
		still={tutorial}
		{onword}
		{onpaint}
		onpainted={(text, line) => onpainted(text, { line })}
	/>
{/snippet}

{#snippet status()}
	<p class={['note', { low: text !== undefined, placed: tutorial }]} role="status">{note}</p>
{/snippet}

<section aria-label="Camera" {...hole}>
	{#if text !== undefined}
		<TextView
			bind:this={textView}
			{text}
			{run}
			{read}
			ontext={change}
			{onpaint}
			onpainted={(text, run) => onpainted(text, { run })}
		/>
	{:else if filming}
		<LiveView bind:this={liveView} onproblem={(why) => (unavailable = `No camera: ${why}`)} />
	{:else if picture && tutorial}
		<TutorialView words={picture} status={note ? status : undefined}>{@render view(picture)}</TutorialView>
	{:else if picture}
		{@render view(picture)}
	{/if}

	{#if note && !tutorial}{@render status()}{/if}

	<div class="controls">
		<label class="round" {@attach squish}>
			<Key name="library" />
			<input type="file" accept="image/*" aria-label="Open a picture" onchange={openFile} />
		</label>
		{#if filming}
			<button
				class="main"
				aria-label="Take a picture"
				disabled={!liveView?.isOpen()}
				{@attach squish}
				onclick={() => take(() => liveView!.shoot())}
			>
				<Key name="shoot" />
			</button>
		{:else}
			<button
				class="main"
				aria-label={picture && text !== undefined ? 'Back to the picture' : 'Use the camera'}
				onclick={look}
				{@attach squish}
			>
				<Key name="camera" />
			</button>
		{/if}
		<button class="round" aria-label="Write a text" onclick={write} {@attach squish}><Key name="text" /></button>
		{#if text !== undefined}
			<button
				class={['round', 'clear', { empty: text === '' }]}
				aria-label="Clear the text"
				onclick={() => textView!.clear()}
				{@attach squish}
			>
				<Key name="clear" />
			</button>
		{/if}
	</div>
</section>

<style>
	section {
		--round: 2.48rem;
		--main: 3.28rem;
		--apart: 2.12rem;
		--low: 0.35rem;
		container-type: inline-size;
		position: relative;
		border-radius: 1.6rem;
		background: var(--night);
		overflow: hidden;
	}
	.note {
		position: absolute;
		top: 1.1rem;
		left: 50%;
		width: max-content;
		max-width: calc(100% - 8.5rem);
		margin: 0;
		padding: 0.25rem 0.8rem;
		border-radius: var(--kneaded);
		background: var(--cream);
		box-shadow: var(--relief);
		color: #2d1b49;
		font-size: 0.875rem;
		font-weight: 600;
		text-align: center;
		translate: -50% 0;
	}
	.low {
		top: auto;
		bottom: calc(var(--low) + var(--main) + 0.5rem);
	}
	.placed {
		position: static;
		max-width: none;
		white-space: normal;
		translate: none;
	}
	.controls {
		position: absolute;
		right: 0;
		bottom: var(--low);
		left: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.5rem var(--apart);
		pointer-events: none;
	}
	.controls > * {
		pointer-events: auto;
	}
	.round,
	.main {
		position: relative;
		border-radius: 50%;
		filter: drop-shadow(0 3px 4px rgb(15 5 35 / 0.45));
	}
	.round {
		width: var(--round);
		height: var(--round);
	}
	.main {
		width: var(--main);
		height: var(--main);
	}
	.clear {
		position: absolute;
		right: 0.8rem;
	}
	.empty {
		visibility: hidden;
	}
	@container (max-width: 20rem) {
		.controls:has(.clear) {
			flex-wrap: nowrap;
			justify-content: space-between;
			gap: 0;
			padding-inline: 0.8rem;
		}
		.clear {
			position: relative;
			right: 0;
		}
	}
	input {
		position: absolute;
		inset: 0;
		opacity: 0;
	}
</style>
