<!--
	@component
	A text to write in and to select from.
	While the keyboard is closed, one finger selects the characters it is dragged over, two fingers scroll,
	and a tap opens the keyboard. While it is open, the text behaves like any other text field,
	and what is selected in it by the mouse, the keys or the handles of the phone counts too.
	The parts of every sentence are drawn under its characters, on a layer of their own.
-->
<script lang="ts">
	import { flushSync, onDestroy } from 'svelte';
	import { partsOf, type Part, type Sentence } from './bands';
	import { onFingers, type Pen } from './fingers';
	import RoleLabel from './RoleLabel.svelte';
	import { areasOf, letterAt, lettersOf, rangeOf, runOf } from './typeset';
	import type { Area, Point } from './view';
	import { placeOfChange, sentencesOf, textIn, type Run } from './writing';

	interface Props {
		text: string;
		/** The characters in the focus. */
		run: Run | undefined;
		/** Splits a sentence into words and finds the parts they play, or undefined until the dictionaries are loaded. */
		read: ((sentence: string) => Sentence) | undefined;
		/** Takes the text with every change of it, but not while a character is still being spelled. */
		ontext: (text: string) => void;
		/** Takes the text of a selection with every change of it, and undefined if it is given up. */
		onpaint: (text: string | undefined) => void;
		/** Takes the text of a selection, and its place, once it is finished. */
		onpainted: (text: string, run: Run) => void;
	}
	let { text, run, read, ontext, onpaint, onpainted }: Props = $props();

	/** A piece of a part in one line, by the place in the pane right under its characters. */
	interface Piece extends Point {
		role: Part['role'];
		width: number;
		/** Whether it is the widest piece of its part, which has the name of the role. */
		widest: boolean;
	}

	const HIGHLIGHT = 'selected-text';
	const LONGEST = 100;
	const REST = 300;

	let pane: HTMLElement;
	let field: HTMLElement;
	let writing = $state(false);
	let composing = false;
	let pressed = false;
	let resting: ReturnType<typeof setTimeout> | undefined;
	/** The text as it is on the page, with what is still being spelled. */
	let shown = $derived(text);
	let unfinished = $state.raw<Run>();
	let pieces = $state.raw<Piece[]>([]);

	const letters = $derived(lettersOf(text));
	const spelledAt = $derived(shown === text ? undefined : placeOfChange(text, shown));
	const parts = $derived(
		sentencesOf(shown)
			.filter(({ start, end }) => spelledAt === undefined || spelledAt < start || spelledAt >= end)
			.flatMap(partsIn)
	);

	const pen: Pen = {
		draw(line) {
			const [from, to] = [letterNear(line[0]!), letterNear(line.at(-1)!)];
			if (!from || !to) return;
			select({ start: Math.min(from.start, to.start), end: Math.max(from.end, to.end) });
		},
		lift: finish,
		drop: () => select(undefined)
	};

	onDestroy(() => clearTimeout(resting));

	$effect(() => giveUpSelectionBeside(run));

	/** Gives up the selection of the browser if something else is in the focus, as after a swipe. */
	function giveUpSelectionBeside(run: Run | undefined): void {
		const selection = getSelection()!;
		const selected = runOf(field, selection);
		if (selected && (selected.start !== run?.start || selected.end !== run.end)) selection.collapseToEnd();
	}

	/** Shows a selection that is not finished yet, or gives it up. */
	function select(run: Run | undefined): void {
		unfinished = run;
		onpaint(run && textIn(text, run));
	}

	function finish(): void {
		if (unfinished) onpainted(textIn(text, unfinished), unfinished);
		unfinished = undefined;
	}

	/** Finishes the selection of the browser once it stays the same, but not while the mouse still holds it. */
	function finishAtRest(): void {
		clearTimeout(resting);
		if (!pressed) resting = setTimeout(finish, REST);
	}

	/** Follows the selection of the browser. One of a long text is left out, as it is made to copy or delete that. */
	function followSelection(): void {
		if (!writing || composing) return;
		const selected = runOf(field, getSelection()!);
		if (selected && selected.end - selected.start <= LONGEST) {
			select(selected);
			finishAtRest();
		} else if (unfinished) {
			select(undefined);
		}
	}

	/** Gives up the selection of the browser where the mouse is pressed, as dragging it from there would move the text. */
	function letGo({ pointerType, button, shiftKey }: PointerEvent): void {
		const selection = getSelection()!;
		if (pointerType === 'mouse' && button === 0 && !shiftKey && runOf(field, selection)) selection.collapseToEnd();
	}

	function press(down: boolean): void {
		pressed = down;
		if (unfinished && writing) finishAtRest();
	}

	function leave(): void {
		finish();
		writing = false;
	}

	/** The area of a letter in the pane, as high as its line. */
	function areaOf(letter: Run): Area {
		const { left, top } = pane.getBoundingClientRect();
		const { x, y, width, height } = rangeOf(field, letter).getBoundingClientRect();
		const line = parseFloat(getComputedStyle(field).lineHeight);
		return { x: x - left, y: y - top - (line - height) / 2, width, height: line };
	}

	function letterNear(point: Point): Run | undefined {
		return letterAt(letters, point, areaOf);
	}

	function follow(target: HTMLElement): () => void {
		return onFingers(target, {
			pen,
			move([from], [to]) {
				if (from && to) target.scrollBy(0, from.y - to.y);
			},
			tap(_, at) {
				const letter = letterNear(at);
				if (!letter) return write();
				const { x, y, width, height } = areaOf(letter);
				const passed = at.x > x + width / 2 || at.y > y + height;
				write(passed ? letter.end : letter.start);
			}
		});
	}

	function partsIn({ start, end }: Run): Part[] {
		if (!read) return [];
		const parts = partsOf(read(shown.slice(start, end)));
		return parts.map((part) => ({ role: part.role, start: start + part.start, end: start + part.end }));
	}

	function piecesOf(part: Part): Piece[] {
		const { left, top } = pane.getBoundingClientRect();
		const areas = areasOf(field, part);
		const greatest = Math.max(...areas.map(({ width }) => width));
		const widest = areas.findIndex(({ width }) => width === greatest);
		return areas.map(({ x, y, width, height }, index) => ({
			role: part.role,
			x: x - left,
			y: y - top + pane.scrollTop + height,
			width,
			widest: index === widest
		}));
	}

	/** Keeps the parts under their characters whenever the text changes or has another width. */
	function keepPlaced(field: HTMLElement): () => void {
		const all = parts;
		const observer = new ResizeObserver(() => (pieces = all.flatMap(piecesOf)));
		observer.observe(field);
		return () => observer.disconnect();
	}

	/** Shows the text and what is selected of it. What is being written stays as it is. */
	function show(field: HTMLElement): (() => void) | undefined {
		if (field.textContent !== text) field.textContent = text;
		const selected = unfinished ?? run;
		if (!selected) return undefined;
		CSS.highlights.set(HIGHLIGHT, new Highlight(rangeOf(field, selected)));
		return () => CSS.highlights.delete(HIGHLIGHT);
	}

	function take(): void {
		shown = field.textContent;
		if (!composing && shown !== text) ontext(shown);
	}

	function compose(started: boolean): void {
		composing = started;
		take();
	}

	/** Opens the keyboard with the caret at a place of the text, or at its end. */
	export function write(place = text.length): void {
		writing = true;
		flushSync();
		field.focus();
		const caret = rangeOf(field, { start: place, end: place });
		getSelection()!.setBaseAndExtent(caret.startContainer, caret.startOffset, caret.endContainer, caret.endOffset);
	}

	/** Deletes the text, to write another one. */
	export function clear(): void {
		ontext('');
		write();
	}
</script>

<svelte:document onselectionchange={followSelection} />
<svelte:window
	onpointerdown={() => press(true)}
	onpointerup={() => press(false)}
	onpointercancel={() => press(false)}
/>

<div class={['pane', { writing }]} bind:this={pane} {@attach !writing && follow}>
	<div class="corner"></div>
	<div
		class={['text', { blank: shown === '' }]}
		bind:this={field}
		{@attach show}
		{@attach keepPlaced}
		contenteditable={writing ? 'plaintext-only' : false}
		role="textbox"
		tabindex="-1"
		aria-multiline="true"
		aria-label="Chinese text"
		lang="zh"
		spellcheck="false"
		autocapitalize="off"
		oninput={take}
		oncompositionstart={() => compose(true)}
		oncompositionend={() => compose(false)}
		onpointerdown={letGo}
		onblur={leave}
	></div>
	<div class="parts" aria-hidden="true">
		{#each pieces as { role, x, y, width, widest }, index (index)}
			<div style:left="{x}px" style:top="{y}px" style:width="{width}px"><RoleLabel {role} bare={!widest} /></div>
		{/each}
	</div>
</div>

<style>
	.pane {
		position: absolute;
		inset: 0;
		background: var(--surface);
		overflow-y: auto;
		overscroll-behavior: contain;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.writing {
		touch-action: pan-y;
		user-select: text;
		-webkit-user-select: text;
	}
	.corner {
		float: right;
		width: 4.4rem;
		height: 4.3rem;
	}
	.text {
		min-height: 100%;
		padding: 0.85rem 1rem 4.4rem;
		font-size: 1.6rem;
		line-height: 1.85;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		caret-color: var(--accent);
		outline: 0;
	}
	.text::selection,
	.text::highlight(selected-text) {
		background-color: var(--pick);
		color: var(--pick-ink);
	}
	.parts {
		position: absolute;
		top: -0.2rem;
		left: 0;
		pointer-events: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.parts > div {
		container-type: inline-size;
		position: absolute;
		padding-inline: 1px;
	}
	.blank::before {
		position: absolute;
		color: var(--muted);
		content: '中文…';
		opacity: 0.6;
		pointer-events: none;
	}
</style>
