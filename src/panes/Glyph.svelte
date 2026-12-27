<script lang="ts">
	import type { Drawing } from '../chars';

	let { glyph, strokes }: Drawing = $props();
</script>

{#if strokes}
	<svg viewBox="0 0 1024 1024" role="img" aria-label={glyph}>
		<g transform="scale(1, -1) translate(0, -900)">
			{#each strokes as { outline, role }, index (index)}<path class={role} d={outline} />{/each}
		</g>
	</svg>
{:else}
	<span lang="zh">{glyph}</span>
{/if}

<style>
	svg,
	span {
		display: block;
		width: 3.35em;
		height: 3.35em;
	}
	span {
		width: 1.08em;
		height: 1.08em;
		font-size: 3.1em;
		line-height: 1.08;
		text-align: center;
	}
	path {
		fill: var(--ink);
	}
	.meaning {
		fill: var(--meaning);
	}
	.sound {
		fill: var(--sound);
	}
	.both {
		fill: var(--both);
	}
	.neither {
		fill: var(--neither);
	}
</style>
