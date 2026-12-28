<script lang="ts">
	import { stretchesOf, type Sentence, type Stretch } from './bands';
	import RoleLabel from './RoleLabel.svelte';

	interface Props {
		sentence: Sentence;
		/** Takes the place of a word among the Chinese words. */
		onword: (place: number) => void;
	}
	let { sentence, onword }: Props = $props();
</script>

{#snippet row(stretches: Stretch[])}
	{#each stretches as { text, place, role, over }, index (index)}{#if role && over}<span class="banded">
				<span>{@render row(over)}</span>
				<RoleLabel {role} />
			</span>{:else if place !== undefined}<button onclick={() => onword(place)}>
				{text}
			</button>{:else}{text}{/if}{/each}
{/snippet}

<span lang="zh">{@render row(stretchesOf(sentence))}</span>

<style>
	span {
		color: var(--ink);
	}
	.banded {
		display: inline-grid;
		max-width: 100%;
		margin: 0 0.05rem 0.15rem;
		text-align: center;
	}
	.banded .banded {
		margin-bottom: 0.1rem;
	}
	button {
		display: inline;
		margin: 0 0.08em;
		padding: 0 0.16em;
		border-radius: 0.4rem;
		background: color-mix(in srgb, var(--dough) 16%, transparent);
		user-select: text;
		-webkit-user-select: text;
	}
</style>
