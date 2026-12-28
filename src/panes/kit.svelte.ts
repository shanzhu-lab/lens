import { Chars } from '../chars';
import { Grammar } from '../grammar';
import { followLoading } from '../load';
import { Recognizer } from '../ocr';
import { storeForOffline } from '../offline';
import { Words } from '../words';

/** What text is explained with. */
export interface Library {
	words: Words;
	chars: Chars;
	grammar: Grammar;
}

/** Everything Lens reads and explains text with. It starts to load at once, and is stored for offline use after that. */
export class Kit {
	readonly recognizer = new Recognizer();
	/** Settles with the library, and rejects if it cannot be loaded. */
	readonly loading: Promise<Library> = this.#loadLibrary();
	#library = $state.raw<Library>();
	#percent = $state(0);
	#ready = $state(false);
	#failure = $state<string>();
	readonly #progress = $derived(this.#percent < 100 ? `Loading ${this.#percent}%` : 'Starting');
	readonly #note = $derived(this.#failure ?? (this.#ready ? undefined : this.#progress));

	constructor() {
		followLoading((share) => (this.#percent = Math.floor(100 * share)));
		void this.#start();
	}

	/** The library once it is loaded, which can be before the recognizer is ready. */
	get library(): Library | undefined {
		return this.#library;
	}

	/** How far loading is or why it failed, or undefined once everything is loaded. */
	get note(): string | undefined {
		return this.#note;
	}

	/** Frees the recognizer. Nothing can be read afterwards. */
	close(): void {
		this.recognizer.close();
	}

	async #loadLibrary(): Promise<Library> {
		const [words, chars, grammar] = await Promise.all([Words.load(), Chars.load(), Grammar.load()]);
		this.#library = { words, chars, grammar };
		return this.#library;
	}

	async #start(): Promise<void> {
		try {
			await Promise.all([this.loading, this.recognizer.ready]);
			this.#ready = true;
		} catch (error) {
			this.#failure = String(error);
			return;
		}
		await storeForOffline();
	}
}
