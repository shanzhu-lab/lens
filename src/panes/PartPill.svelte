<script lang="ts">
	import type { Character } from '../character';
	import type { Part, Role } from '../chars';
	import PartPill from './PartPill.svelte';
	import { squish } from './squish';

	interface Props {
		part: Part;
		/** The glyph of the part that this one is a part of, if it is. */
		within?: string | undefined;
		oncharacter: (character: Character) => void;
	}
	let { part, within, oncharacter }: Props = $props();

	const roles: Record<Role, string> = {
		meaning: 'Signifikum',
		sound: 'Phonetikum',
		both: 'Signifikum & Phonetikum',
		neither: 'Komponente'
	};
	const forms = { heute: '', traditionell: 'trad.', historisch: 'hist.', japanisch: 'jap.' };
	const { target } = $derived(part);
	const meaning = $derived(part.role === 'sound' && part.reading ? undefined : part.meaning);
	const reading = $derived(part.role === 'sound' || part.role === 'both' ? part.reading : undefined);
</script>

{#snippet content()}
	{#if part.glyph}
		<span class="glyphs" lang="zh">
			{part.glyph}{#each part.otherGlyphs as glyph (glyph)}<span class="other">{glyph}</span>{/each}
		</span>
	{/if}
	<span class="said">
		<span class="role">{roles[part.role]}{part.certain ? '' : '?'}</span>
		{#if meaning}<span>„{meaning}“</span>{/if}
		{#if reading}<span>{reading}</span>{/if}
		{#if within}<span class="form">in <span lang="zh">{within}</span></span>
		{:else if forms[part.form]}<span class="form">{forms[part.form]}</span>{/if}
	</span>
{/snippet}

<li class={[part.role, { uncertain: !part.certain }]} lang="de">
	{#if target}
		<button class="lump" onclick={() => oncharacter(target)} {@attach squish}>{@render content()}</button>
	{:else}
		<span class="lump">{@render content()}</span>
	{/if}
</li>
{#each part.parts as inner, index (index)}<PartPill part={inner} within={part.glyph} {oncharacter} />{/each}

<style>
	li {
		--lump-ink: var(--cream);
		display: flex;
		min-width: 0;
	}
	.meaning {
		--lump: var(--meaning-dough);
	}
	.sound {
		--lump: var(--sound-dough);
	}
	.both {
		--lump: var(--both-dough);
	}
	.neither {
		--lump: var(--neither-dough);
	}
	.lump {
		display: flex;
		align-items: center;
		gap: 0.35em;
		padding: 0.1em 0.65em 0.12em 0.5em;
		font-size: 0.78rem;
		line-height: 1.3;
		text-align: left;
	}
	.uncertain > .lump {
		outline: 1px dashed color-mix(in srgb, var(--lump-ink) 60%, transparent);
		outline-offset: -3px;
	}
	.glyphs {
		font-size: 1.45em;
		white-space: nowrap;
	}
	.other {
		margin-left: 0.15em;
		opacity: 0.75;
		font-size: 0.8em;
	}
	.said {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.35em;
	}
	.role {
		font-weight: 600;
		white-space: nowrap;
	}
	.form {
		opacity: 0.8;
	}
</style>
