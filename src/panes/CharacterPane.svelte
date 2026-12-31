<script lang="ts" module>
	import notice from './art/notice.webp';

	new Image().src = notice;
</script>

<script lang="ts">
	import type { Character } from '../character';
	import type { Explanation } from '../chars';
	import Glyph from './Glyph.svelte';
	import PartPill from './PartPill.svelte';
	import Shutter from './Shutter.svelte';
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

	const missing = $derived(character !== undefined && !explanation);
</script>

<section aria-label="Character">
	<Shutter
		show={explanation}
		painted={missing ? notice : zhu}
		says={missing ? 'No entry for this character' : undefined}
		{onback}
		{onforward}
	>
		{#snippet children(explanation)}
			<article>
				<div class="plate">
					{#each explanation.drawings as drawing (drawing.glyph)}<Glyph {...drawing} />{/each}
				</div>
				<div class="facts">
					<dl lang="de">
						{#each explanation.senses as { pinyin, label, gloss }, index (index)}
							<dt>
								{#each pinyin as syllable, place (place)}{place ? '\u00a0/ ' : ''}<span class="pinyin">
										{syllable}
									</span>{/each}{label ?? ''}
							</dt>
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
								class={['link', piece.kind]}
								lang={piece.kind === 'glyph' ? 'zh' : undefined}
								onclick={() => piece.target && oncharacter(piece.target)}
							>
								{piece.text}
							</button>{:else}<span class={piece.kind} lang={piece.kind === 'glyph' ? 'zh' : undefined}>
								{piece.text}
							</span>{/if}{/each}
				</p>
			</article>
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
		grid-template-columns: fit-content(45%) minmax(0, 1fr);
		gap: 0 0.5rem;
		align-items: baseline;
		margin: 0;
	}
	dt {
		color: var(--muted);
		font-size: var(--lead-size);
	}
	dt .pinyin {
		color: var(--accent);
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
</style>
