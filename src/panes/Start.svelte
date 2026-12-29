<script lang="ts">
	import { onMount } from 'svelte';
	import { download } from 'virtual:lens-size';
	import App from './App.svelte';
	import { keepDrawn } from './dough';
	import { Kit } from './kit.svelte';
	import { squish } from './squish';

	interface Props {
		/** Whether to start without asking, as nothing large is left to download. */
		stored: boolean;
	}
	let { stored }: Props = $props();

	let kit = $state.raw<Kit>();
	const megabytes = Math.ceil(download / 1e6);

	onMount(() => {
		if (stored) load();
		return () => kit?.close();
	});

	function load(): void {
		kit = new Kit();
	}
</script>

{#if kit && (stored || !kit.note)}
	<App {kit} />
{:else if !stored}
	<main>
		<article>
			<canvas {@attach keepDrawn({ patty: 'cream' })} aria-hidden="true"></canvas>
			<h1>Shanzhu Lens</h1>
			<p>
				Shanzhu Lens reads Chinese text on your device, so your pictures never leave it. To do this, it downloads its
				models and dictionaries once (about {megabytes} MB) and stores them on your device.
			</p>
			{#if kit}
				<p class="note" role="status">{kit.note}</p>
			{:else}
				<button onclick={load} {@attach squish}>
					<canvas {@attach keepDrawn({ patty: 'green' })} aria-hidden="true"></canvas>
					Download {megabytes} MB
				</button>
			{/if}
		</article>
	</main>
{/if}

<style>
	main {
		display: grid;
		place-items: center;
		height: 100dvh;
		padding: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right))
			max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
		background: var(--dough);
	}
	article {
		position: relative;
		isolation: isolate;
		max-width: 26rem;
		padding: 1.7rem 1.8rem 1.9rem;
		color: #2d1b49;
		text-align: center;
	}
	canvas {
		position: absolute;
		z-index: -1;
		inset: 0;
		width: 100%;
		height: 100%;
		filter: drop-shadow(2px 5px 5px rgb(15 5 35 / 0.5));
	}
	h1 {
		margin: 0;
		color: var(--rind);
		font-size: 1.5rem;
		font-weight: 800;
	}
	p {
		margin: 0.8rem 0 1.2rem;
	}
	.note,
	button {
		padding: 0.95rem 1.7rem;
		font-weight: 700;
	}
	.note {
		margin: 0;
		overflow-wrap: anywhere;
	}
	button {
		position: relative;
		isolation: isolate;
		color: var(--pick-ink);
	}
</style>
