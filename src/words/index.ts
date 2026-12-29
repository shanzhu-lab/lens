import type { Character } from '../character';
import { load } from '../load';
import { Cedict, type Entry } from './cedict';
import { CHINESE, Segmenter, type Segment } from './segment';

export type { Entry, Example, Sense } from './cedict';
export { CHINESE, type Segment } from './segment';

const RUN = /[\s|[\](),;:]+|[^\s|[\](),;:]+/g;

/** An entry with the dictionary it is from and the language it explains the word in. */
export interface Lookup extends Entry {
	dictionary: string;
	language: string;
}

/** The characters entries lead with, in both forms, and all entries that lead with them. */
export interface Headword {
	simplified: string;
	traditional: string;
	lookups: Lookup[];
}

/** A character of a word with its pinyin in the first entry, or undefined if no entry gives one for each character. */
export interface SpokenCharacter extends Character {
	pinyin: string | undefined;
}

/** A word with its Chinese characters in both forms and what the dictionaries say of it. */
export interface Word {
	text: string;
	characters: SpokenCharacter[];
	headwords: Headword[];
}

function headwordsOf(lookups: Lookup[]): Headword[] {
	const headwords = new Map<string, Headword>();
	for (const lookup of lookups) {
		const { simplified, traditional } = lookup;
		const forms = `${simplified} ${traditional}`;
		const headword = headwords.get(forms);
		if (headword) headword.lookups.push(lookup);
		else headwords.set(forms, { simplified, traditional, lookups: [lookup] });
	}
	return [...headwords.values()];
}

/** HanDeDict and CC-CEDICT: they split a text into words and explain each. */
export class Words {
	readonly #handedict: Cedict;
	readonly #cedict: Cedict;
	readonly #segmenter: Segmenter;

	constructor(handedict: string, cedict: string) {
		this.#handedict = new Cedict(handedict);
		this.#cedict = new Cedict(cedict);
		this.#segmenter = new Segmenter(
			(word) => this.#frequencyOf(word),
			Math.max(this.#handedict.longest, this.#cedict.longest)
		);
	}

	/** Loads both dictionaries. */
	static async load(): Promise<Words> {
		const texts = ['data/handedict.u8', 'data/cedict.u8'].map(async (path) => (await load(path)).text());
		const [handedict, cedict] = (await Promise.all(texts)) as [string, string];
		return new Words(handedict, cedict);
	}

	/** The segments of a text, its Chinese words and what stands between them. */
	split(text: string): Segment[] {
		return this.#segmenter.split(text);
	}

	/**
	 * The segments of the text of a sense, as those of any text.
	 * But a headword that stands alone between spaces, brackets and the like is one word, as the sense refers to its entry.
	 */
	splitSense(text: string): Segment[] {
		return [...text.matchAll(RUN)].flatMap(({ 0: run, index }) =>
			CHINESE.test(run) && this.#frequencyOf(run) !== undefined
				? [{ text: run, start: index, chinese: true }]
				: this.split(run).map((segment) => ({ ...segment, start: index + segment.start }))
		);
	}

	/** What the dictionaries say of a word, under each headword HanDeDict first. */
	look(text: string): Word {
		const headwords = headwordsOf([
			...this.#handedict.find(text).map((entry) => ({ ...entry, dictionary: 'HanDeDict', language: 'de' })),
			...this.#cedict.find(text).map((entry) => ({ ...entry, dictionary: 'CC-CEDICT', language: 'en' }))
		]);
		const [first] = headwords;
		const simplified = [...(first?.simplified ?? text)];
		const traditional = [...(first?.traditional ?? text)];
		if (simplified.length !== traditional.length) throw new Error(`The forms of ${text} differ in length`);
		const characters = simplified
			.map((character, index) => ({ simplified: character, traditional: traditional[index]! }))
			.filter(({ simplified: character }) => CHINESE.test(character));
		const syllables = first?.lookups[0]?.syllables ?? [];
		const spoken = syllables.length === characters.length ? syllables : [];
		return {
			text,
			characters: characters.map((character, index) => ({ ...character, pinyin: spoken[index] })),
			headwords
		};
	}

	#frequencyOf(word: string): number | undefined {
		return this.#handedict.frequencyOf(word) ?? this.#cedict.frequencyOf(word);
	}
}
