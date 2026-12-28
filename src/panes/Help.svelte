<script lang="ts">
	import {
		data,
		deployed,
		impressum,
		libraries,
		loadLicense,
		loadNotice,
		loadSoftware,
		models,
		organization,
		sourceCode,
		type Credit
	} from '../credits';
	import cross from './art/close.webp';
	import questionMark from './art/help.webp';
	import Frame, { hole } from './Frame.svelte';
	import { squish } from './squish';

	interface Props {
		/** Whether the page is open, over everything but its button. */
		open: boolean;
	}
	let { open = $bindable() }: Props = $props();

	const licenses = [...new Set([...data, ...models].map(({ license }) => license))];

	function closeOnEscape({ key }: KeyboardEvent): void {
		if (key === 'Escape') open = false;
	}

	function nameOf(repository: string): string {
		return new URL(repository).pathname.slice(1);
	}
</script>

<svelte:window onkeydown={closeOnEscape} />

{#snippet link(address: string, title: string)}
	<a href={address} target="_blank" rel="noreferrer">{title}</a>
{/snippet}

{#snippet text(title: string, load: () => Promise<string>)}
	<details>
		<summary><span>{title}</span></summary>
		{#await load()}
			<p>Loading</p>
		{:then loaded}
			<pre>{loaded}</pre>
		{:catch error}
			<p>{String(error)}</p>
		{/await}
	</details>
{/snippet}

{#snippet credit({ title, author, source, license, change, repository, notice }: Credit)}
	<li>
		{@render link(source, title)} by {author}, {license}: {change}.
		{#if repository}Built in {@render link(repository, nameOf(repository))}.{/if}
		{#if notice}{@render text('Notice', () => loadNotice(notice))}{/if}
	</li>
{/snippet}

<button
	aria-label={open ? 'Close help and credits' : 'Help and credits'}
	aria-expanded={open}
	onclick={() => (open = !open)}
	{@attach squish}
>
	<img src={questionMark} alt="" hidden={open} />
	<img src={cross} alt="" hidden={!open} />
</button>

{#if open}
	<div class="cover">
		<article aria-label="Help and credits" {...hole}>
			<header><h1>Shanzhu Lens</h1></header>
			<div class="content">
				<p>
					Shanzhu Lens explains the Chinese characters around you. Its purpose is not to translate, but to help you
					learn to read. Point it at a sign, a menu or a page, and tap a word, or drag to select entire sentences.
				</p>
				<ul>
					<li>Take a picture, open one, or write a text.</li>
					<li>Tap a word, or paint over characters with one finger to select them all.</li>
					<li>Pinch to zoom, and drag with two fingers to move.</li>
					<li>In a text, tap to edit it, and drag over characters to select them.</li>
					<li>Tap T on a picture to open its text and correct what was misread.</li>
					<li>Pick a character of the selection, and tap its parts to walk on.</li>
					<li>Open the examples of a word, and tap a word in them to look it up.</li>
					<li>Swipe right over the word or the character to go back, and left to go forward.</li>
				</ul>
				<p>
					A part gives its character the <b class="meaning">meaning</b>, the <b class="sound">sound</b>,
					<b class="both">both</b> or <b class="neither">neither</b>.
				</p>
				<p>
					Under the sentences of a text, under one you drag over in a picture, and under the examples of a word, are
					their parts: the subject (subj), predicate (pred) and object (obj), what modifies a noun (attr) or a verb
					(adv), and the complement (comp). A pivot is the object of one verb and the subject of the next. The parts are
					found by rules, which leave out what they do not settle and are sometimes wrong.
				</p>
				<p class="privacy">
					<strong>
						Your pictures and texts are never uploaded and never stored. Text is recognized on your device.
					</strong>
				</p>

				<section class="install">
					<h2>Install</h2>
					<p>Put Shanzhu Lens on your Home Screen to open it like an app, full screen and without a connection.</p>
					<ul>
						<li>
							<b>iPhone and iPad</b>: in Safari, tap Share, then <b>Add to Home Screen</b>. Share may be behind the
							<kbd>⋯</kbd> button, and Add to Home Screen behind <b>View More</b>.
						</li>
						<li><b>Android</b>: in Chrome, tap <kbd>⋮</kbd>, then <b>Add to Home screen</b> or <b>Install app</b>.</li>
					</ul>
					<p>Then open it from there once with a connection and let it load. After that it works without one.</p>
				</section>

				<h2>Data and Acknowledgements</h2>
				<ul>
					{#each data as dataset (dataset.title)}{@render credit(dataset)}{/each}
				</ul>
				<p>
					The source code of Shanzhu Lens is at {@render link(sourceCode, 'github.com/shanzhu-lab/lens')}, and the
					public projects of Shanzhu are at {@render link(organization, 'github.com/shanzhu-lab')}.
				</p>
				<h2>Models</h2>
				<ul>
					{#each models as model (model.title)}{@render credit(model)}{/each}
				</ul>
				<h2>Licenses</h2>
				{#each licenses as license (license)}{@render text(license, () => loadLicense(license))}{/each}
				<h2>Software</h2>
				<ul>
					{#each libraries as library (library.title)}{@render credit(library)}{/each}
				</ul>
				{#await loadSoftware() then packages}
					{#each packages as { name, version, license, text: terms } (name)}
						{@render text(`${name} ${version}, ${license}`, () => Promise.resolve(terms))}
					{/each}
				{:catch error}
					<p>{String(error)}</p>
				{/await}
				<h2>FAQ</h2>
				<details>
					<summary><span>Why does the page look like modeling clay?</span></summary>
					<p>Why not?</p>
				</details>
				<footer>
					{#if deployed}
						<p>
							Last deployed
							<time datetime={deployed.toISOString()}>
								{deployed.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}
							</time>
						</p>
					{/if}
					<p>{@render link(impressum, 'Impressum')}</p>
				</footer>
			</div>
		</article>
		<Frame />
	</div>
{/if}

<style>
	button {
		z-index: 4;
		grid-area: 1 / 1;
		place-self: start end;
		width: 3.75rem;
		height: 3.75rem;
		margin: 0.35rem;
		filter: drop-shadow(0 3px 4px rgb(15 5 35 / 0.4));
	}
	img {
		width: 100%;
		height: 100%;
		-webkit-user-drag: none;
		-webkit-touch-callout: none;
	}
	img:not([hidden]) {
		display: block;
	}
	.cover {
		position: absolute;
		z-index: 3;
		inset: 0;
		padding: var(--rim);
		background: var(--dough);
	}
	article {
		display: flex;
		flex-direction: column;
		height: 100%;
		border-radius: 1.6rem;
		background: var(--surface);
		overflow: hidden;
	}
	header {
		display: flex;
		flex: none;
		align-items: center;
		height: 4.45rem;
		padding: 0 var(--goods-inline);
		border-bottom: 1.5px solid var(--line);
	}
	.content {
		flex: 1;
		min-height: 0;
		padding: 0.6rem var(--goods-inline) 1rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	h1,
	h2 {
		margin: 0;
		color: var(--accent);
		font-size: 1.5rem;
		font-weight: 800;
	}
	h2 {
		margin-top: 1.5rem;
		font-size: 1.1rem;
	}
	ul {
		margin: 0.4rem 0;
		padding-left: 1.2rem;
	}
	li {
		margin: 0.3rem 0;
	}
	kbd {
		display: inline-grid;
		place-items: center;
		width: 1.35em;
		height: 1.35em;
		border: 1.5px solid var(--line);
		border-radius: 50%;
		background: var(--plate);
		color: var(--accent);
		font: inherit;
		font-weight: 800;
		line-height: 1;
		vertical-align: middle;
	}
	@media (display-mode: standalone) {
		.install {
			display: none;
		}
	}
	.privacy {
		padding: 0.6rem 0.8rem;
		border-radius: var(--kneaded);
		background: var(--accent);
		color: var(--surface);
	}
	details {
		margin: 0.4rem 0;
		padding: 0 0.8rem;
		border: 1.5px solid var(--line);
		border-radius: var(--kneaded);
		background: var(--plate);
	}
	summary {
		padding: 0.35rem 0;
		cursor: pointer;
	}
	summary span {
		margin-left: 0.4rem;
	}
	pre {
		margin: 0.25rem 0 0.6rem;
		font-size: 0.75rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	footer {
		margin-top: 1.5rem;
		text-align: center;
	}
	.meaning {
		color: var(--meaning);
	}
	.sound {
		color: var(--sound);
	}
	.both {
		color: var(--both);
	}
	.neither {
		color: var(--neither);
	}
</style>
