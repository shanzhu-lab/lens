<script lang="ts">
	import { onMount } from 'svelte';
	import { isSameCharacter, type Character } from '../character';
	import { Chars } from '../chars';
	import { followLoading } from '../load';
	import { Recognizer } from '../ocr';
	import { storeForOffline } from '../offline';
	import { Words, type Segment } from '../words';
	import CameraPane from './CameraPane.svelte';
	import CharacterPane from './CharacterPane.svelte';
	import Frame from './Frame.svelte';
	import Help from './Help.svelte';
	import { marksOf, type Mark } from './marks';
	import { Trail } from './trail';
	import WordPane from './WordPane.svelte';
	import { placeOfChange } from './writing';

	interface Library {
		words: Words;
		chars: Chars;
	}

	/** What is looked at: a character, and the word it came from by its place among the words of the text. */
	interface Focus {
		place: number;
		word: string;
		character: Character;
	}

	const recognizer = new Recognizer();
	const loading = loadLibrary();

	let library = $state.raw<Library>();
	let trail = $state.raw(new Trail<Focus>());
	let picture = $state.raw<ImageBitmap>();
	let marks = $state.raw<Mark[]>([]);
	let segments = $state.raw<Segment[]>();
	let message = $state<string>();
	let percent = $state(0);
	let ready = $state(false);
	let failure = $state<string>();
	let helping = $state(false);
	let reading = new AbortController();

	const progress = $derived(percent < 100 ? `Loading ${percent}%` : 'Starting');
	const loadingNote = $derived(failure ?? (ready ? undefined : progress));
	const focus = $derived(trail.current);
	const text = $derived(focus?.word);
	const word = $derived(text === undefined ? undefined : library?.words.look(text));
	const character = $derived(focus?.character);
	const explanation = $derived(character && library?.chars.explain(character));

	onMount(() => {
		followLoading((share) => (percent = Math.floor(100 * share)));
		void start();
		return () => recognizer.close();
	});

	async function loadLibrary(): Promise<Library> {
		const [words, chars] = await Promise.all([Words.load(), Chars.load()]);
		library = { words, chars };
		return library;
	}

	async function start(): Promise<void> {
		try {
			await Promise.all([loading, recognizer.ready]);
			ready = true;
		} catch (error) {
			failure = String(error);
			return;
		}
		await storeForOffline();
	}

	function clear(): AbortSignal {
		reading.abort();
		reading = new AbortController();
		const old = picture;
		picture = undefined;
		old?.close();
		segments = undefined;
		marks = [];
		message = undefined;
		trail = new Trail();
		return reading.signal;
	}

	function focusOf({ words }: Library, text: string, place: number): Focus {
		const [character] = words.look(text).characters;
		if (!character) throw new Error(`${text} has no Chinese character`);
		return { place, word: text, character };
	}

	async function readPicture(taken: ImageBitmap): Promise<void> {
		const signal = clear();
		picture = taken;
		try {
			const [loaded] = await Promise.all([loading, recognizer.ready]);
			if (signal.aborted) return;
			message = 'Reading';
			const pieces = await recognizer.read(taken);
			if (signal.aborted) return;
			marks = marksOf(pieces, (text) => loaded.words.split(text));
			const [first] = marks;
			if (first) trail = new Trail([focusOf(loaded, first.text, 0)]);
			message = first ? undefined : 'No Chinese text found';
		} catch (error) {
			if (!signal.aborted) message = String(error);
		}
	}

	async function readText(text: string): Promise<void> {
		const { signal } = reading;
		try {
			const loaded = await loading;
			if (signal.aborted) return;
			const before = (segments ?? []).map((segment) => segment.text).join('');
			segments = loaded.words.split(text);
			const place = placeOfChange(before, segments);
			const word = place === undefined ? undefined : textsOf(segments)[place];
			if (place === undefined || !word) trail = new Trail();
			else if (focus?.place === place && focus.word === word) trail = new Trail([focus]);
			else trail = new Trail([focusOf(loaded, word, place)]);
		} catch (error) {
			if (!signal.aborted) message = String(error);
		}
	}

	function textsOf(split: Segment[]): string[] {
		return split.filter(({ chinese }) => chinese).map(({ text }) => text);
	}

	/** Looks at something else. Looking at the same again changes nothing, so no shutter moves. */
	function look(next: Focus): void {
		if (focus?.place === next.place && isSameCharacter(focus.character, next.character)) return;
		trail = trail.walk(next);
	}

	function chooseWord(place: number): void {
		const text = picture ? marks[place]?.text : textsOf(segments ?? [])[place];
		if (!library || !text) throw new Error(`There is no word ${place}`);
		look(focusOf(library, text, place));
	}

	function chooseCharacter(chosen: Character): void {
		if (focus) look({ ...focus, character: chosen });
	}
</script>

<main>
	<div class="panes" inert={helping}>
		<CameraPane
			{picture}
			{marks}
			{segments}
			{message}
			loading={loadingNote}
			focused={focus?.place}
			onpicture={readPicture}
			ontext={readText}
			onclear={clear}
			onword={chooseWord}
		/>
		<WordPane {word} {character} oncharacter={chooseCharacter} />
		<CharacterPane
			{character}
			{explanation}
			oncharacter={chooseCharacter}
			onback={() => (trail = trail.back())}
			onforward={() => (trail = trail.forward())}
		/>
	</div>
	<Frame />
	<Help bind:open={helping} />
</main>

<style>
	main {
		--gutter: 0.875rem;
		--side: 0.75rem;
		--top: max(var(--side), env(safe-area-inset-top) - 0.4rem);
		position: relative;
		display: grid;
		grid-auto-flow: row;
		grid-auto-rows: minmax(0, 1fr);
		grid-auto-columns: minmax(0, 1fr);
		gap: var(--gutter);
		height: 100dvh;
		padding: var(--top) max(var(--side), env(safe-area-inset-right))
			max(var(--side), env(safe-area-inset-bottom) - 1.25rem) max(var(--side), env(safe-area-inset-left));
		background: var(--dough);
	}
	.panes {
		display: contents;
	}
	.panes > :global(section) {
		min-width: 0;
		min-height: 0;
	}
	.panes > :global(section:first-child) {
		grid-area: 1 / 1;
	}
	@media (orientation: landscape) {
		main {
			grid-auto-flow: column;
		}
	}
</style>
