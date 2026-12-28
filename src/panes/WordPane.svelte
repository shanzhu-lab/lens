<script lang="ts">
	import type { Character } from '../character';
	import type { Word } from '../words';
	import type { Band, Sentence } from './bands';
	import Example from './Example.svelte';
	import Shutter from './Shutter.svelte';
	import Sign from './Sign.svelte';
	import shan from './art/shan.webp';

	interface Props {
		/** The words that are selected. */
		words: Word[];
		/** The parts the words play in their sentence. */
		bands: Band[];
		/** The place of the word that is explained among them, or undefined while they are still being selected. */
		current: number | undefined;
		/** The word that is explained. */
		word: Word | undefined;
		/** The character the Character pane shows. */
		character: Character | undefined;
		/** Whether to explain the selection. */
		tutorial: boolean;
		/** What to tell the user in place of the selection, while there is none. */
		hint: string | undefined;
		/** Splits an example into words and finds the parts they play. */
		read: (example: string) => Sentence;
		/** Takes a character and the place of its word. */
		oncharacter: (character: Character, place: number) => void;
		/** Takes an example and the place of one of its words. */
		onexample: (example: string, place: number) => void;
		/** Goes to what was looked at before. */
		onback: () => void;
		/** Goes to what was looked at after, once gone back. */
		onforward: () => void;
	}
	let {
		words,
		bands,
		current,
		word,
		character,
		tutorial,
		hint,
		read,
		oncharacter,
		onexample,
		onback,
		onforward
	}: Props = $props();
</script>

<section aria-label="Word">
	<Sign {words} {bands} {current} {character} {tutorial} {hint} {oncharacter} />
	<Shutter show={word} painted={shan} {onback} {onforward}>
		{#snippet children({ text, headwords })}
			{#each headwords as { simplified, traditional, lookups } (simplified + traditional)}
				<article>
					{#each lookups as { dictionary, language, pinyin, senses }, index (index)}
						<h2>
							<span class="pinyin">{pinyin}</span>
							{#if index === 0}
								{#if simplified !== text}<span class="other" lang="zh-Hans">{simplified}</span>{/if}
								{#if traditional !== text && traditional !== simplified}
									<span class="other" lang="zh-Hant">{traditional}</span>
								{/if}
							{/if}
							<small class="lump">{dictionary}</small>
						</h2>
						<ol lang={language} class={{ single: senses.length === 1 }}>
							{#each senses as { text, examples }, number (number)}
								<li>
									{text}
									{#if examples.length > 0}
										<details>
											<summary class="lump">{examples.length} ex.</summary>
											<div class="examples">
												{#each examples as { chinese, translation }, example (example)}
													<p>
														<Example sentence={read(chinese)} onword={(place) => onexample(chinese, place)} />
														{translation}
													</p>
												{/each}
											</div>
										</details>
									{/if}
								</li>
							{/each}
						</ol>
					{/each}
				</article>
			{:else}
				<p class="none">No entry for <span lang="zh">{text}</span></p>
			{/each}
		{/snippet}
	</Shutter>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
	}
	article + article {
		margin-top: 0.6rem;
		padding-top: 0.4rem;
		border-top: 1px solid var(--line);
	}
	h2 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.5rem;
		margin: 0;
		font-size: inherit;
		font-weight: normal;
	}
	ol + h2 {
		margin-top: 0.4rem;
	}
	.other {
		color: var(--muted);
		font-size: 1.25rem;
		line-height: 1.2;
	}
	.pinyin {
		color: var(--accent);
		font-size: var(--lead-size);
		font-weight: 700;
	}
	small,
	summary {
		font-size: var(--tag-size);
		font-weight: 700;
	}
	small {
		margin-left: auto;
		padding: 0.12rem 0.6rem;
	}
	ol {
		margin: 0.1rem 0 0;
		padding-left: 1.4rem;
	}
	ol.single {
		padding-left: 0;
		list-style: none;
	}
	li::marker {
		color: var(--muted);
		font-size: 0.8rem;
		font-weight: 700;
	}
	details {
		display: inline;
	}
	.examples {
		margin: 0.3rem 0 0.4rem;
		padding: 0.3rem 0.7rem;
		border: 1.5px solid var(--line);
		border-radius: var(--kneaded);
		color: var(--muted);
	}
	summary {
		display: inline-block;
		padding: 0.08rem 0.6rem;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	p {
		margin: 0;
	}
	p + p {
		margin-top: 0.2rem;
	}
	.none {
		color: var(--muted);
	}
</style>
