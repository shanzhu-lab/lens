<script lang="ts">
	import { isSameCharacter, type Character } from '../character';
	import type { Word } from '../words';
	import Arrow from './Arrow.svelte';
	import { keepDrawn } from './dough';
	import { squish } from './squish';
	import { wiggle } from './wiggle';

	interface Props {
		words: Word[];
		/** The place of the word that is explained, or undefined if none of them is yet. */
		current: number | undefined;
		/** The character that is shown, which need not be one of the word. */
		character: Character | undefined;
		/** Whether to explain that the letters can be chosen. */
		tutorial: boolean;
		/** Takes a character and the place of its word. */
		oncharacter: (character: Character, place: number) => void;
	}
	let { words, current, character, tutorial, oncharacter }: Props = $props();

	const letters = $derived(words.flatMap(lettersOf));

	/** Shows the row from its start whenever other words are selected. */
	function rewind(row: HTMLElement): void {
		if (words) row.scrollLeft = 0;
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

<header lang="zh" style:--letters={letters.length} {@attach rewind}>
	{#if tutorial && letters.length > 0}
		<div class="room" lang="en">
			<p><span class="hint">Select words&nbsp;and characters</span> <Arrow shape="right" /></p>
		</div>
	{/if}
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
</header>

<style>
	header {
		position: relative;
		z-index: 2;
		display: flex;
		flex: none;
		justify-content: safe center;
		gap: 0.1rem;
		height: 3.7rem;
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
		height: 100%;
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
	button {
		flex: 0 1 2.5rem;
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
