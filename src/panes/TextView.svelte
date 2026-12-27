<script lang="ts">
	import type { Segment } from '../words';

	interface Props {
		segments: Segment[];
		/** The place of the word in the focus, among the Chinese words. */
		focused: number | undefined;
		onword: (place: number) => void;
	}
	let { segments, focused, onword }: Props = $props();

	const placed = $derived.by(() => {
		let words = 0;
		return segments.map((segment) => ({ ...segment, place: segment.chinese ? words++ : undefined }));
	});
</script>

<p lang="zh">
	{#each placed as { text, start, place } (start)}{#if place !== undefined}<button
				class={{ focused: place === focused }}
				onclick={() => onword(place)}
			>
				{text}
			</button>{:else}{text}{/if}{/each}
</p>

<style>
	p {
		margin: 0;
		padding: 0.4rem 1rem 5rem;
		font-size: 1.6rem;
		line-height: 1.7;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	button {
		display: inline;
		margin: 0 0.12em;
		padding: 0 0.16em;
		border-radius: 0.55rem;
		background: color-mix(in srgb, var(--dough) 16%, transparent);
		user-select: text;
		-webkit-user-select: text;
	}
	.focused {
		background: var(--pick);
		box-shadow: var(--relief);
		color: var(--pick-ink);
	}
</style>
