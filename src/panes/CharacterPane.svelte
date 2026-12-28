<script lang="ts">
	import type { Character } from '../character';
	import type { Explanation } from '../chars';
	import Glyph from './Glyph.svelte';
	import PartPill from './PartPill.svelte';
	import Shutter from './Shutter.svelte';
	import { onSwipe } from './swipe';
	import zhu from './art/zhu.webp';

	interface Props {
		character: Character | undefined;
		/** Guder's explanation of the character, if he has one. */
		explanation: Explanation | undefined;
		oncharacter: (character: Character) => void;
		/** Goes to what was looked at before. */
		onback: () => void;
		/** Goes to what was looked at after, once gone back. */
		onforward: () => void;
	}
	let { character, explanation, oncharacter, onback, onforward }: Props = $props();

	const looked = $derived(character && { character, explanation });

	function followSwipes(target: HTMLElement): () => void {
		return onSwipe(target, { left: () => onforward(), right: () => onback() });
	}
</script>

<section aria-label="Character" {@attach followSwipes}>
	<Shutter show={looked} painted={zhu}>
		{#snippet children({ character, explanation })}
			{#if explanation}
				<article>
					<div class="plate">
						{#each explanation.drawings as drawing (drawing.glyph)}<Glyph {...drawing} />{/each}
					</div>
					<div class="facts">
						<dl lang="de">
							{#each explanation.readings as { pinyin, gloss }, index (index)}
								<dt>{pinyin}</dt>
								<dd>{gloss ?? ''}</dd>
							{/each}
						</dl>
						{#if explanation.nature}<p class="nature" lang="de">{explanation.nature}</p>{/if}
						<ul>
							{#each explanation.parts as part, index (index)}<PartPill {part} {oncharacter} />{/each}
						</ul>
					</div>
					<p class="prose" lang="de">
						{#each explanation.prose as piece, index (index)}{#if piece.kind === 'text'}{piece.text}{:else if piece.kind === 'pinyin'}<span
									class="pinyin"
								>
									{piece.text}
								</span>{:else if piece.target}<button
									class={piece.kind}
									lang={piece.kind === 'glyph' ? 'zh' : undefined}
									onclick={() => piece.target && oncharacter(piece.target)}
								>
									{piece.text}
								</button>{:else}<span class={piece.kind} lang={piece.kind === 'glyph' ? 'zh' : undefined}>
									{piece.text}
								</span>{/if}{/each}
					</p>
				</article>
			{:else}
				<p class="none">Guder does not explain <span lang="zh">{character.simplified}</span></p>
			{/if}
		{/snippet}
	</Shutter>
</section>

<style>
	section {
		--goods-padding: 0;
		display: flex;
		flex-direction: column;
	}
	article {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		min-height: 100%;
		grid-template-rows: auto 1fr;
	}
	.plate {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 0.5rem 0.6rem 0.5rem var(--goods-inline);
		border-right: 1px solid var(--line);
		background: var(--plate);
	}
	.facts {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: center;
		gap: 0.3rem;
		padding: var(--goods-block) var(--goods-inline) 0.5rem 0.8rem;
	}
	@container (max-width: 17rem) {
		.plate {
			padding-inline: 0.5rem 0.3rem;
		}
		.facts {
			padding-inline: 0.5rem;
		}
	}
	dl {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0 0.5rem;
		align-items: baseline;
		margin: 0;
	}
	dt {
		color: var(--accent);
		font-size: var(--lead-size);
		font-weight: 700;
	}
	dd {
		margin: 0;
		hyphens: auto;
		-webkit-hyphens: auto;
		overflow-wrap: anywhere;
	}
	.nature {
		margin: 0;
		color: var(--muted);
		font-size: 0.84rem;
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.prose {
		grid-column: 1 / -1;
		margin: 0;
		padding: 0.5rem var(--goods-inline) var(--goods-block);
		border-top: 1px solid var(--line);
		hyphens: auto;
		-webkit-hyphens: auto;
		overflow-wrap: break-word;
	}
	.prose .pinyin {
		color: var(--accent);
	}
	.glyph {
		font-size: 1.08em;
		line-height: 1;
	}
	.prose button {
		display: inline;
		text-decoration: underline dotted var(--accent);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.2em;
	}
	.prose .number {
		font-size: 0.8em;
		white-space: nowrap;
	}
	.prose button.number {
		padding: 0 0.4em;
		border-radius: 1em;
		background: color-mix(in srgb, var(--accent) 14%, transparent);
		text-decoration: none;
	}
	.none {
		margin: 0;
		padding: var(--goods-block) var(--goods-inline);
		color: var(--muted);
	}
</style>
