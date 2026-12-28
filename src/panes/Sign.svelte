<!--
	@component
	The letters of the selected words, with the parts of the sentence under them.
	It is as high as the rows of parts need, and has room for at least `--least-rows` of them.
-->
<script lang="ts">
	import { isSameCharacter, type Character } from '../character';
	import type { Word } from '../words';
	import Arrow from './Arrow.svelte';
	import { rowsOf, type Band } from './bands';
	import { keepDrawn } from './dough';
	import RoleLabel from './RoleLabel.svelte';
	import { squish } from './squish';
	import { wiggle } from './wiggle';

	interface Props {
		/** The words that are selected. */
		words: Word[];
		/** The parts the words play in their sentence, drawn under them. */
		bands: Band[];
		/** The place of the word that is explained, or undefined while they are still being selected. */
		current: number | undefined;
		/** The character that is shown, which need not be one of the word. */
		character: Character | undefined;
		/** Whether to explain that the letters can be chosen. */
		tutorial: boolean;
		/** What to tell the user in place of the letters, while there are none. */
		hint: string | undefined;
		/** Takes a character and the place of its word. */
		oncharacter: (character: Character, place: number) => void;
	}
	let { words, bands, current, character, tutorial, hint, oncharacter }: Props = $props();

	const letters = $derived(words.flatMap(lettersOf));

	/** Scrolls the row no further than it takes to show the word that is explained, and to its start if there is none. */
	function follow(row: HTMLElement): void {
		const buttons = row.querySelectorAll('button');
		const explained = letters.flatMap(({ place }, index) => (place === current ? [buttons[index]!] : []));
		const [first, last] = [explained.at(0), explained.at(-1)];
		if (!first || !last) row.scrollLeft = 0;
		else {
			const least = last.offsetLeft + last.offsetWidth - row.clientWidth;
			row.scrollLeft = Math.min(Math.max(row.scrollLeft, least), first.offsetLeft);
		}
	}

	/** The columns from the first letter of a word up to the first of another, as grid lines. */
	function columnsOf({ start, end }: Band): string {
		const lineOf = (word: number) => letters.filter(({ place }) => place < word).length + 1;
		return `${lineOf(start)} / ${lineOf(end)}`;
	}

	/** The letters of a word as it is written, the Chinese ones with their character. */
	function lettersOf({ text, characters }: Word, place: number) {
		const left = [...characters];
		return [...text].map((letter) => {
			const [next] = left;
			const own = next && [next.simplified, next.traditional].includes(letter) ? left.shift() : undefined;
			return { letter, own, place };
		});
	}
</script>

<section
	aria-label="Selection"
	lang="zh"
	style:--rows={rowsOf(bands)}
	style:--letters={letters.length}
	{@attach follow}
>
	{#if hint && letters.length === 0}<p class="alone" lang="en">{hint}</p>{/if}
	{#if tutorial && letters.length > 0}
		<div class="room" lang="en">
			<p><span class="hint">Select words&nbsp;and characters</span> <Arrow shape="right" /></p>
		</div>
	{/if}
	<div class="row">
		{#each letters as { letter, own, place }, index (index)}
			{const color = $derived(place === current ? 'green' : 'cream')}
			{const chosen = $derived(place === current && !!own && !!character && isSameCharacter(own, character))}
			<button
				class={color}
				aria-label={letter}
				aria-current={chosen}
				disabled={!own}
				onclick={() => own && oncharacter(own, place)}
				{@attach squish}
				{@attach chosen && wiggle}
			>
				<span lang="zh-Latn">{own?.pinyin}</span>
				<canvas {@attach keepDrawn({ letter, color })}></canvas>
			</button>
		{/each}
		{#each bands as band (`${band.row} ${band.start}`)}
			<div style:grid-row={band.row + 2} style:grid-column={columnsOf(band)}><RoleLabel role={band.role} /></div>
		{/each}
	</div>
	{#if tutorial && bands.length > 0}
		<div class="room parts" lang="en">
			<p><Arrow shape="downLeft" /> <span class="hint">Sentence parts</span></p>
		</div>
	{/if}
</section>

<style>
	section {
		--parts: calc(var(--rows) * 0.95rem);
		--room: max(var(--parts), var(--least-rows, 0) * 0.95rem);
		position: relative;
		z-index: 2;
		display: flex;
		flex: none;
		justify-content: safe center;
		height: calc(3.7rem + var(--room));
		margin: -0.7rem 0 0.1rem;
		padding: 0.2rem 0.3rem;
		overflow: auto hidden;
		scrollbar-width: none;
	}
	.room {
		container-type: inline-size;
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(50% - var(--letters) * 1.3rem + 0.25rem);
		pointer-events: none;
	}
	p {
		display: flex;
		align-items: center;
		justify-content: end;
		gap: 0.15rem;
		height: calc(100% - var(--room));
		margin: 0;
		color: var(--cream);
		font: 700 var(--tag-size) / 1.15 var(--font);
		text-align: center;
	}
	.alone {
		font-size: 0.875rem;
	}
	@container (max-width: 4.85rem) {
		p {
			display: none;
		}
	}
	.hint {
		width: min-content;
	}
	p > :global(svg) {
		width: 1rem;
		height: 1rem;
	}
	.parts {
		inset: 0 0 calc(var(--room) - var(--parts)) auto;
	}
	.parts p {
		align-items: end;
		justify-content: start;
		height: 100%;
		padding-bottom: 0.4rem;
	}
	.parts .hint {
		margin-bottom: 0.8rem;
	}
	.row {
		--gap: 0.1rem;
		display: grid;
		flex: 0 1 calc(var(--letters) * (2.5rem + var(--gap)) - var(--gap));
		grid-template-rows: 3.3rem;
		grid-auto-rows: 0.85rem;
		grid-auto-columns: minmax(min-content, 1fr);
		gap: var(--gap);
	}
	button {
		grid-row: 1;
		filter: drop-shadow(1px 2px 1.5px rgb(15 5 35 / 0.6));
		will-change: transform;
	}
	button:disabled {
		opacity: 1;
	}
	button span {
		display: block;
		min-width: 1.6rem;
		height: 0.8rem;
		padding-inline: 0.1rem;
		color: var(--cream);
		font: 700 0.75rem/0.8rem var(--font);
	}
	.green span {
		color: var(--pick);
	}
	canvas {
		display: block;
		width: 100%;
		height: 2.5rem;
	}
</style>
