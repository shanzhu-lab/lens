<script lang="ts">
	import { onMount } from 'svelte';
	import { isSameCharacter, type Character } from '../character';
	import { Chars } from '../chars';
	import { Grammar } from '../grammar';
	import { followLoading } from '../load';
	import { Recognizer, type Piece } from '../ocr';
	import { storeForOffline } from '../offline';
	import { Words, type Segment } from '../words';
	import { bandsOf, type Band, type Sentence } from './bands';
	import CameraPane from './CameraPane.svelte';
	import CharacterPane from './CharacterPane.svelte';
	import Frame from './Frame.svelte';
	import Help from './Help.svelte';
	import { marksOf, type Mark } from './marks';
	import { paintSample } from './sample';
	import { Trail } from './trail';
	import type { Point } from './view';
	import WordPane from './WordPane.svelte';
	import { placeOfChange } from './writing';

	interface Library {
		words: Words;
		chars: Chars;
		grammar: Grammar;
	}

	/**
	 * Where the selected words are: at a place among the words of the text, under a line painted over the picture,
	 * or in an example of the dictionary.
	 */
	type Source =
		| { place: number; line?: never; example?: never }
		| { place?: never; line: Point[]; example?: never }
		| { place?: never; line?: never; example: string };

	/** What is looked at: the selected words, the current one of them, and a character, which need not be one of it. */
	interface Focus {
		source: Source;
		words: string[];
		/** The parts the words play, if they are a sentence. */
		bands: Band[];
		current: number;
		character: Character;
	}

	const recognizer = new Recognizer();
	const loading = loadLibrary();

	let library = $state.raw<Library>();
	let trail = $state.raw(new Trail<Focus>());
	let picture = $state.raw<ImageBitmap>();
	let sample = $state.raw<ImageBitmap>();
	let pieces = $state.raw<Piece[]>([]);
	let marks = $state.raw<Mark[]>([]);
	let painted = $state<string>();
	let segments = $state.raw<Segment[]>();
	let message = $state<string>();
	let percent = $state(0);
	let ready = $state(false);
	let failure = $state<string>();
	let helping = $state(false);
	let reading = new AbortController();

	const tutorial = $derived(picture !== undefined && picture === sample);
	const progress = $derived(percent < 100 ? `Loading ${percent}%` : 'Starting');
	const loadingNote = $derived(failure ?? (ready ? undefined : progress));
	const focus = $derived(trail.current);
	const unfinished = $derived(textsOf(painted ? (library?.words.split(painted) ?? []) : []));
	const painting = $derived(unfinished.length > 0);
	const selected = $derived(painting ? unfinished : (focus?.words ?? []));
	const words = $derived(selected.flatMap((text) => library?.words.look(text) ?? []));
	const current = $derived(painting ? undefined : focus?.current);
	const bands = $derived(painting ? [] : (focus?.bands ?? []));
	const text = $derived(focus?.words[focus.current]);
	const word = $derived(text === undefined ? undefined : library?.words.look(text));
	const character = $derived(focus?.character);
	const explanation = $derived(character && library?.chars.explain(character));

	void openTutorial();

	onMount(() => {
		followLoading((share) => (percent = Math.floor(100 * share)));
		void start();
		return () => recognizer.close();
	});

	async function loadLibrary(): Promise<Library> {
		const [words, chars, grammar] = await Promise.all([Words.load(), Chars.load(), Grammar.load()]);
		library = { words, chars, grammar };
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

	/** Shows the words to try, so that the camera stays off until it is asked for. */
	async function openTutorial(): Promise<void> {
		const { picture, pieces } = paintSample();
		sample = picture;
		await showPicture(picture, () => Promise.resolve(pieces));
	}

	function clear(): AbortSignal {
		reading.abort();
		reading = new AbortController();
		const old = picture;
		picture = undefined;
		old?.close();
		segments = undefined;
		pieces = [];
		marks = [];
		painted = undefined;
		message = undefined;
		trail = new Trail();
		return reading.signal;
	}

	/** The focus on the first character of one of some words. */
	function focusOf(library: Library, words: string[], source: Source, bands: Band[] = [], current = 0): Focus {
		const word = words[current];
		const character = word && library.words.look(word).characters[0];
		if (!character) throw new Error(`${word} has no Chinese character`);
		return { source, words, bands, current, character };
	}

	async function recognize(taken: ImageBitmap, signal: AbortSignal): Promise<Piece[]> {
		await recognizer.ready;
		if (signal.aborted) return [];
		message = 'Reading';
		return recognizer.read(taken);
	}

	/** Shows a picture and the words in it, once its text is read. */
	async function showPicture(
		taken: ImageBitmap,
		reader: (taken: ImageBitmap, signal: AbortSignal) => Promise<Piece[]>
	): Promise<void> {
		const signal = clear();
		picture = taken;
		try {
			const read = await reader(taken, signal);
			if (signal.aborted) return;
			pieces = read;
			const loaded = await loading;
			if (signal.aborted) return;
			marks = marksOf(read, (text) => loaded.words.split(text));
			const [first] = marks;
			if (first) trail = new Trail([focusOf(loaded, [first.text], { place: 0 })]);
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
			else if (focus?.source.place === place && focus.words[0] === word) trail = new Trail([focus]);
			else trail = new Trail([focusOf(loaded, [word], { place })]);
		} catch (error) {
			if (!signal.aborted) message = String(error);
		}
	}

	function textsOf(split: Segment[]): string[] {
		return split.filter(({ chinese }) => chinese).map(({ text }) => text);
	}

	/** Looks at something else. Looking at the same again changes nothing, so no shutter moves. */
	function look(next: Focus): void {
		const { source, current, character } = focus ?? {};
		const { place, line, example } = next.source;
		const inPlace = source?.place === place && source?.line === line && source?.example === example;
		if (inPlace && current === next.current && character && isSameCharacter(character, next.character)) return;
		trail = trail.walk(next);
	}

	function chooseWord(place: number): void {
		const text = picture ? marks[place]?.text : textsOf(segments ?? [])[place];
		if (!library || !text) throw new Error(`There is no word ${place}`);
		look(focusOf(library, [text], { place }));
	}

	function choosePainted(text: string, line: Point[]): void {
		painted = undefined;
		if (!library) return;
		const { segments, bands } = read(text);
		const words = textsOf(segments);
		if (words.length > 0) look(focusOf(library, words, { line }, bands));
	}

	function chooseExample(example: string, place: number): void {
		if (!library) throw new Error('There are no examples before the dictionaries are loaded');
		const { segments, bands } = read(example);
		look(focusOf(library, textsOf(segments), { example }, bands, place));
	}

	/**
	 * Splits a text into words and finds the parts they play.
	 * The rules read simplified Chinese, so a word is given to them in that.
	 */
	function read(text: string): Sentence {
		if (!library) throw new Error('No text can be read before the dictionaries are loaded');
		const { words, grammar } = library;
		const segments = words.split(text);
		const bands = bandsOf(segments, (all) =>
			grammar.analyze(all.map(({ text }) => words.look(text).headwords[0]?.simplified ?? text))
		);
		return { segments, bands };
	}

	function goBack(): void {
		trail = trail.back();
	}

	function goForward(): void {
		trail = trail.forward();
	}

	function chooseCharacter(chosen: Character, current = focus?.current): void {
		if (focus && current !== undefined) look({ ...focus, current, character: chosen });
	}
</script>

<main>
	<div class="panes" inert={helping}>
		<CameraPane
			{picture}
			{tutorial}
			{pieces}
			{marks}
			{segments}
			{message}
			loading={loadingNote}
			focused={focus?.source.place}
			line={focus?.source.line}
			onpicture={(taken) => showPicture(taken, recognize)}
			ontext={readText}
			onclear={clear}
			onword={chooseWord}
			onpaint={(text) => (painted = text)}
			onpainted={choosePainted}
		/>
		<WordPane
			{words}
			{bands}
			{current}
			{word}
			{character}
			{tutorial}
			{read}
			oncharacter={chooseCharacter}
			onexample={chooseExample}
			onback={goBack}
			onforward={goForward}
		/>
		<CharacterPane {character} {explanation} oncharacter={chooseCharacter} onback={goBack} onforward={goForward} />
	</div>
	<Frame />
	<Help bind:open={helping} />
</main>

<style>
	main {
		--gutter: 0.875rem;
		--side: 0.75rem;
		--rim: max(var(--side), env(safe-area-inset-top) - 0.4rem) max(var(--side), env(safe-area-inset-right))
			max(var(--side), env(safe-area-inset-bottom) - 1.25rem) max(var(--side), env(safe-area-inset-left));
		position: relative;
		display: grid;
		grid-auto-flow: row;
		grid-auto-rows: minmax(0, 1fr);
		grid-auto-columns: minmax(0, 1fr);
		gap: var(--gutter);
		height: 100dvh;
		padding: var(--rim);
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
