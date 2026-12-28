<script lang="ts">
	import { isSameCharacter, type Character } from '../character';
	import type { Role } from '../grammar';
	import type { Word } from '../words';
	import Arrow from './Arrow.svelte';
	import type { Band } from './bands';
	import { keepDrawn } from './dough';
	import { squish } from './squish';
	import { wiggle } from './wiggle';

	interface Props {
		words: Word[];
		/** The parts the words play in their sentence, drawn under them. */
		bands: Band[];
		/** The place of the word that is explained, or undefined if none of them is yet. */
		current: number | undefined;
		/** The character that is shown, which need not be one of the word. */
		character: Character | undefined;
		/** Whether to explain that the letters can be chosen. */
		tutorial: boolean;
		/** Takes a character and the place of its word. */
		oncharacter: (character: Character, place: number) => void;
	}
	let { words, bands, current, character, tutorial, oncharacter }: Props = $props();

	const labels: Record<Role, string> = {
		subject: 'subj',
		predicate: 'pred',
		object: 'obj',
		attributive: 'attr',
		adverbial: 'adv',
		complement: 'comp',
		pivot: 'pivot'
	};
	const letters = $derived(words.flatMap(lettersOf));
	const rows = $derived(Math.max(0, ...bands.map(({ row }) => row + 1)));

	/** Shows the row from its start whenever other words are selected. */
	function rewind(row: HTMLElement): void {
		if (words) row.scrollLeft = 0;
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

<header lang="zh" style:--rows={rows} style:--letters={letters.length} {@attach rewind}>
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
			<abbr
				class={['lump', band.role]}
				lang="en"
				title={band.role}
				style:grid-row={band.row + 2}
				style:grid-column={columnsOf(band)}
			>
				{labels[band.role]}
			</abbr>
		{/each}
	</div>
	{#if tutorial && bands.length > 0}
		<div class="room parts" lang="en">
			<p><Arrow shape="downLeft" /> <span class="hint">Sentence parts</span></p>
		</div>
	{/if}
</header>

<style>
	header {
		position: relative;
		z-index: 2;
		display: flex;
		flex: none;
		justify-content: safe center;
		height: calc(3.7rem + var(--rows) * 0.95rem);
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
		height: calc(100% - var(--rows) * 0.95rem);
		margin: 0;
		color: var(--cream);
		font: 700 var(--tag-size) / 1.15 var(--font);
		text-align: center;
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
		inset: 0 0 0 auto;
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
	abbr {
		--subject: #a8412f;
		--object: #8a4fae;
		--lump-ink: var(--cream);
		border-radius: 0.4rem;
		font: 700 0.62rem/0.85rem var(--font);
		text-align: center;
		text-decoration: none;
	}
	.subject,
	.pivot {
		--lump: var(--subject);
	}
	.predicate {
		--lump: #4c6f1d;
	}
	.object {
		--lump: var(--object);
	}
	.attributive {
		--lump: #7d5c17;
	}
	.adverbial {
		--lump: #2f6a7c;
	}
	.complement {
		--lump: #a83a6c;
	}
	.pivot {
		background-image: linear-gradient(90deg, var(--object) 50%, transparent 50%);
	}
</style>
