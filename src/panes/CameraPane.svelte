<script lang="ts">
	import { flushSync } from 'svelte';
	import { openPicture } from '../camera';
	import type { Piece } from '../ocr';
	import type { Segment } from '../words';
	import { hole } from './Frame.svelte';
	import Key from './Key.svelte';
	import LiveView from './LiveView.svelte';
	import type { Mark } from './marks';
	import PictureView from './PictureView.svelte';
	import { squish } from './squish';
	import TextView from './TextView.svelte';
	import TutorialView from './TutorialView.svelte';
	import type { Point } from './view';

	interface Props {
		/** The picture that is read, or undefined to show the live image or a text. */
		picture: ImageBitmap | undefined;
		/** Whether the picture is the one to try in the tutorial. */
		tutorial: boolean;
		/** The text read in the picture. */
		pieces: Piece[];
		marks: Mark[];
		/** The segments of the text that is written, or undefined if none is. */
		segments: Segment[] | undefined;
		/** What to tell the user about the picture or text, if anything. */
		message: string | undefined;
		/** How far loading is or why it failed, or undefined once everything is loaded. */
		loading: string | undefined;
		focused: number | undefined;
		/** The line painted over the characters in the focus. */
		line: Point[] | undefined;
		onpicture: (picture: ImageBitmap) => void;
		/** Takes the text with every change of it. */
		ontext: (text: string) => void;
		/** Takes the picture or text away. */
		onclear: () => void;
		onword: (place: number) => void;
		/** Takes the text under a line with every change of it, and undefined if the line is given up. */
		onpaint: (text: string | undefined) => void;
		/** Takes the text under a line, and the line, once it is finished. */
		onpainted: (text: string, line: Point[]) => void;
	}
	let {
		picture,
		tutorial,
		pieces,
		marks,
		segments,
		message,
		loading,
		focused,
		line,
		onpicture,
		ontext,
		onclear,
		onword,
		onpaint,
		onpainted
	}: Props = $props();

	let liveView = $state<LiveView>();
	let field = $state<HTMLTextAreaElement>();
	let unavailable = $state<string>();
	let problem = $state<string>();
	let writing = $state(false);

	const live = $derived(!picture && !writing);
	const filming = $derived(live && !unavailable);
	const note = $derived(
		problem ?? message ?? (segments?.length || marks.length ? undefined : loading) ?? (live ? unavailable : undefined)
	);

	async function take(shot: () => Promise<ImageBitmap>): Promise<void> {
		problem = undefined;
		try {
			const taken = await shot();
			writing = false;
			onpicture(taken);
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
		writing = false;
		onclear();
	}

	function write(): void {
		problem = undefined;
		writing = true;
		onclear();
		flushSync();
		field!.value = '';
		field!.focus();
	}
</script>

{#snippet view(picture: ImageBitmap)}
	<PictureView {picture} {pieces} {marks} {focused} {line} still={tutorial} {onword} {onpaint} {onpainted} />
{/snippet}

{#snippet status()}
	<p class={['note', { under: writing, placed: tutorial }]} role="status">{note}</p>
{/snippet}

<section aria-label="Camera" {...hole}>
	{#if filming}
		<LiveView bind:this={liveView} onproblem={(why) => (unavailable = `No camera: ${why}`)} />
	{:else if picture && tutorial}
		<TutorialView words={picture} status={note ? status : undefined}>{@render view(picture)}</TutorialView>
	{:else if picture}
		{@render view(picture)}
	{:else if writing}
		<div class="writing">
			<textarea
				bind:this={field}
				oninput={({ currentTarget }) => ontext(currentTarget.value)}
				rows="1"
				lang="zh"
				aria-label="Chinese text"
				placeholder="中文…"></textarea>
			<div class="words"><TextView segments={segments ?? []} {focused} {onword} /></div>
		</div>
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
			<button class="main" aria-label="Use the camera" onclick={look} {@attach squish}><Key name="camera" /></button>
		{/if}
		<button class="round" aria-label="Write a new text" onclick={write} {@attach squish}><Key name="text" /></button>
	</div>
</section>

<style>
	section {
		--round: 2.48rem;
		--main: 3.28rem;
		--apart: 2.12rem;
		--low: 0.35rem;
		position: relative;
		border-radius: 1.6rem;
		background: var(--night);
		overflow: hidden;
	}
	.writing {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		background: var(--surface);
	}
	textarea {
		field-sizing: content;
		flex: none;
		width: calc(100% - 5.25rem);
		max-height: 4rem;
		margin: 0.85rem 0 0.25rem 0.85rem;
		padding: 0.35rem 0.8rem;
		border: 1.5px solid var(--line);
		border-radius: var(--kneaded);
		background: var(--field);
		font-family: var(--font-hanzi);
		font-size: 1.1rem;
		line-height: 1.4;
		outline: 0;
		overflow-y: auto;
		resize: none;
	}
	textarea:focus {
		border-color: var(--accent);
	}
	.words {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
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
	.under {
		top: 5.2rem;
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
	input {
		position: absolute;
		inset: 0;
		opacity: 0;
	}
</style>
