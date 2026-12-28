<!--
	@component
	What Lens opens with: a few words to try, and what the controls do, written around them with arrows.
	It fits a pane of any size and shape, and the words can be painted over from anywhere in it.
	The sizes of the round buttons are those the pane sets.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Arrow from './Arrow.svelte';
	import type { Size } from './view';

	interface Props {
		/** The size of the picture of the words. */
		words: Size;
		/** What to tell the user in place of the tip, as long as the words cannot be tried. */
		status: Snippet | undefined;
		/** The picture of the words. */
		children: Snippet;
	}
	let { words, status, children }: Props = $props();
</script>

{#snippet panes()}<span>Dictionary<br />and<br />Character<br />Explanations</span>{/snippet}

<div class="pane">
	<div class="tutorial" style:--ratio={words.width / words.height}>
		<p class="help">Help & Credits <Arrow shape="right" /></p>
		<div class="lesson">
			<div class="tip">
				{#if status}
					{@render status()}
				{:else}
					<p><span class="narrow"><Arrow shape="leftAndDown" /></span>Tap or select multiple<br />words by dragging</p>
				{/if}
			</div>
			<div class="words">
				{@render children()}
				{#if !status}<span class="wide"><Arrow shape="downRight" /></span>{/if}
			</div>
			<p class="panes beside">{@render panes()} <Arrow shape="right" /></p>
		</div>
		<p class="panes below">{@render panes()} <Arrow shape="down" /></p>
		<div class="buttons">
			<p class="round">Open a picture <Arrow shape="downRight" /></p>
			<p class="main">Get started <Arrow shape="down" /></p>
			<p class="round">Type text <Arrow shape="downLeft" /></p>
		</div>
	</div>
</div>

<style>
	.pane {
		container-type: size;
		position: absolute;
		inset: 0;
	}
	.tutorial {
		--help: 2.6rem;
		--tip: 1.75rem;
		--panes: 0rem;
		--labels: 2.8rem;
		--controls: calc(var(--low) + var(--main));
		--left: 0.5rem;
		--gap: min(0.5rem, 1.5cqh);
		--free: calc(100cqh - var(--help) - var(--tip) - 2 * var(--gap) - var(--panes) - var(--labels) - var(--controls));
		--height: min(4.7rem, (100cqw - 1rem) / var(--ratio), max(1.6rem, var(--free)));
		display: flex;
		flex-direction: column;
		height: 100%;
		padding-bottom: calc(var(--controls) + 0.1rem);
		color: var(--cream);
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.15;
		white-space: nowrap;
		pointer-events: none;
		user-select: none;
		-webkit-user-select: none;
	}
	p {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin: 0;
	}
	.help {
		position: absolute;
		top: 0.65rem;
		right: 4.4rem;
	}
	.lesson {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 0;
		padding-top: var(--help);
	}
	.tip {
		display: flex;
		align-items: center;
		align-self: start;
		flex: none;
		height: var(--tip);
		margin-left: var(--left);
	}
	.tip p {
		display: block;
	}
	.words {
		position: relative;
		flex: none;
		height: var(--height);
		margin: var(--gap) 0;
		aspect-ratio: var(--ratio);
	}
	.words :global(.pane) {
		overflow: visible;
		pointer-events: auto;
	}
	.words :global(.pane)::before {
		position: absolute;
		inset: -100vmax;
		content: '';
	}
	.narrow {
		float: left;
		margin: 0.3rem 0.1rem 0 0.3rem;
	}
	.wide {
		display: none;
		position: absolute;
		top: -0.1rem;
		right: calc(95.5% + 0.45rem);
	}
	.panes {
		font-size: var(--tag-size);
		text-align: center;
	}
	.beside {
		display: none;
		align-self: end;
		flex: none;
		height: var(--panes);
		margin-right: 0.7rem;
	}
	.below {
		position: absolute;
		right: 0.3rem;
		bottom: 0.15rem;
		flex-direction: column;
		gap: 0;
	}
	.buttons {
		display: flex;
		align-items: end;
		justify-content: center;
		gap: var(--apart);
	}
	.buttons p {
		flex-direction: column;
		gap: 0;
		text-align: center;
	}
	.round {
		--aside: -0.4rem;
		width: var(--round);
		white-space: normal;
		translate: var(--aside) 0.1rem;
	}
	.round:last-child {
		--aside: 0.4rem;
	}
	.main {
		width: var(--main);
		font-size: 1.25rem;
		line-height: 1.1;
	}
	@container (max-width: 13rem) {
		.buttons {
			visibility: hidden;
		}
	}
	@container (min-width: 20rem) {
		.tutorial {
			--help: 0.2rem;
			--height: min(4.7rem, (100cqw - 8.5rem) / var(--ratio), var(--free));
			--left: max(1rem, min(50cqw - 0.455 * var(--height) * var(--ratio) - 2.1rem, 100cqw - 20.3rem));
		}
		.narrow {
			display: none;
		}
		.wide {
			display: block;
		}
		.round > :global(svg) {
			translate: 0.8rem 0;
		}
		.round:last-child > :global(svg) {
			translate: -0.8rem 0;
		}
		.round {
			white-space: nowrap;
			--aside: -3.2rem;
		}
		.round:last-child {
			--aside: 2.1rem;
		}
	}
	@media (orientation: landscape) {
		.tutorial {
			--panes: 3.3rem;
		}
		.beside {
			display: flex;
		}
		.below {
			display: none;
		}
	}
</style>
