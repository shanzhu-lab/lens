import { syllablesOf, withToneMarks } from './pinyin';

const SCHEMA = '#! schema=1\n';
const ENTRY = /^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/$/;
const PINYIN_IN_SENSE = /\[([^\]\u3400-\u9fff]*\d)\]/g;

/** An example of a sense, in simplified characters. */
export interface Example {
	chinese: string;
	translation: string;
}

/** One meaning of a word, with its examples. */
export interface Sense {
	text: string;
	examples: Example[];
}

/** An entry of a dictionary. */
export interface Entry {
	simplified: string;
	traditional: string;
	pinyin: string;
	/** The syllables of the pinyin, one for each Chinese character in nearly every entry. */
	syllables: string[];
	senses: Sense[];
}

function exampleOf(raw: string): Example {
	const [chinese = '', ...translation] = raw.split(' -- ');
	const forms = chinese.trim().split(' ');
	return {
		chinese: forms.length === 2 ? forms[1]! : chinese.trim(),
		translation: translation.join(' -- ').trim()
	};
}

function senseOf(raw: string): Sense {
	const [text = '', ...examples] = raw.split(/;?\s*Bsp\.:\s*/);
	return {
		text: text.replace(PINYIN_IN_SENSE, (_, pinyin: string) => `[${withToneMarks(pinyin)}]`).trim(),
		examples: examples.map((example) => exampleOf(example.replace(/;\s*$/, '')))
	};
}

/**
 * A dictionary in CEDICT format with a frequency for each entry, as `dict-handedict` and `dict-cedict` build it.
 * It keeps the text of the file and reads an entry when it is asked for.
 */
export class Cedict {
	/** The length of the longest headword. */
	readonly longest: number;
	readonly #text: string;
	readonly #starts: number[] = [];
	readonly #frequencies: number[] = [];
	readonly #indices = new Map<string, number | number[]>();

	constructor(text: string) {
		if (!text.startsWith(SCHEMA)) throw new Error('The dictionary is not of schema 1');
		this.#text = text;
		let longest = 0;
		let comment = text.indexOf('\n\n') + 2;
		while (comment < text.length) {
			const start = text.indexOf('\n', comment) + 1;
			const frequency = Number(text.slice(text.lastIndexOf(' ', start) + 1, start - 1));
			const end = text.indexOf('\n', start);
			if (text[comment] !== '#' || start === 0 || end < 0 || Number.isNaN(frequency)) {
				throw new Error(`The dictionary has no entry at ${comment}`);
			}
			const middle = text.indexOf(' ', start);
			const traditional = text.slice(start, middle);
			const simplified = text.slice(middle + 1, text.indexOf(' ', middle + 1));
			this.#add(simplified);
			if (traditional !== simplified) this.#add(traditional);
			this.#starts.push(start);
			this.#frequencies.push(frequency);
			longest = Math.max(longest, simplified.length, traditional.length);
			comment = end + 1;
		}
		this.longest = longest;
	}

	/** The entries of a simplified or traditional headword, the most frequent first. */
	find(headword: string): Entry[] {
		return this.#indicesOf(headword).map((index) => this.#read(index));
	}

	/** The Zipf frequency of a headword, 0 if it has none, and undefined if it is no headword. */
	frequencyOf(headword: string): number | undefined {
		const [first] = this.#indicesOf(headword);
		return first === undefined ? undefined : this.#frequencies[first];
	}

	#indicesOf(headword: string): number[] {
		const found = this.#indices.get(headword);
		return found === undefined ? [] : typeof found === 'number' ? [found] : found;
	}

	#add(headword: string): void {
		const index = this.#starts.length;
		const found = this.#indices.get(headword);
		if (found === undefined) this.#indices.set(headword, index);
		else if (typeof found === 'number') this.#indices.set(headword, [found, index]);
		else found.push(index);
	}

	#read(index: number): Entry {
		const start = this.#starts[index]!;
		const line = this.#text.slice(start, this.#text.indexOf('\n', start));
		const match = ENTRY.exec(line);
		if (!match) throw new Error(`The dictionary has a broken entry: ${line}`);
		const [, traditional, simplified, pinyin, senses] = match as unknown as [string, string, string, string, string];
		return {
			simplified,
			traditional,
			pinyin: withToneMarks(pinyin),
			syllables: syllablesOf(pinyin),
			senses: senses.split('/').map(senseOf)
		};
	}
}
