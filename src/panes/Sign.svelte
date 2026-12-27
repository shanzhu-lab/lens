<script lang="ts">
	import { isSameCharacter, type Character } from '../character';
	import type { Word } from '../words';
	import { keepDrawn } from './dough';
	import { squish } from './squish';

	interface Props {
		word: Word | undefined;
		/** The character that is shown, which need not be one of the word. */
		character: Character | undefined;
		oncharacter: (character: Character) => void;
	}
	let { word, character, oncharacter }: Props = $props();

	/** The letters of the word as it is written, the Chinese ones with their character and whether it is shown. */
	const letters = $derived.by(() => {
		const left = [...(word?.characters ?? [])];
		return [...(word?.text ?? '')].map((letter) => {
			const [next] = left;
			const written = next && [next.simplified, next.traditional].includes(letter);
			if (!written) return { letter, own: undefined, chosen: false };
			left.shift();
			return { letter, own: next, chosen: !!character && isSameCharacter(next, character) };
		});
	});
</script>

<header lang="zh">
	{#each letters as { letter, own, chosen }, index (index)}
		<button
			aria-label={letter}
			aria-current={chosen}
			disabled={!own}
			onclick={() => own && oncharacter(own)}
			{@attach squish}
		>
			<canvas {@attach keepDrawn({ letter, color: chosen ? 'green' : 'cream' })}></canvas>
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
		height: 2.6rem;
		margin-top: -0.35rem;
		overflow: auto hidden;
		scrollbar-width: none;
	}
	button {
		flex: 0 1 2.5rem;
		min-width: 1.6rem;
		height: 2.5rem;
		filter: drop-shadow(1px 2px 1.5px rgb(15 5 35 / 0.6));
	}
	button:disabled {
		opacity: 1;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
