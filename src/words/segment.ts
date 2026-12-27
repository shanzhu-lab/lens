/** Matches a Chinese character. */
export const CHINESE = /\p{Script=Han}/u;

/** A part of a text, either a Chinese word or what stands between words. */
export interface Segment {
	text: string;
	start: number;
	chinese: boolean;
}

interface Split {
	score: number;
	length: number;
	chinese: boolean;
}

const ZIPF_OF_CERTAINTY = 9;
const ZIPF_OF_UNRANKED = 1;
const ZIPF_OF_UNKNOWN = -1;

/** Splits texts into their most probable words. */
export class Segmenter {
	readonly #frequencyOf: (word: string) => number | undefined;
	readonly #longest: number;

	/** Takes the Zipf frequency of each word, 0 for a word without one, and the length of the longest word. */
	constructor(frequencyOf: (word: string) => number | undefined, longest: number) {
		this.#frequencyOf = frequencyOf;
		this.#longest = longest;
	}

	/** The segments of the text, which together are the whole text. */
	split(text: string): Segment[] {
		const segments: Segment[] = [];
		const splits = this.#bestSplits(text);
		for (let start = 0; start < text.length;) {
			const { length, chinese } = splits[start]!;
			const part = text.slice(start, start + length);
			const last = segments.at(-1);
			if (last && !last.chinese && !chinese) last.text += part;
			else segments.push({ text: part, start, chinese });
			start += length;
		}
		return segments;
	}

	#bestSplits(text: string): Split[] {
		const splits = new Array<Split>(text.length + 1);
		splits[text.length] = { score: 0, length: 0, chinese: false };
		const scoreOf = (zipf: number, end: number) => zipf - ZIPF_OF_CERTAINTY + (splits[end]?.score ?? -Infinity);
		for (let start = text.length - 1; start >= 0; start--) {
			const character = String.fromCodePoint(text.codePointAt(start)!);
			const { length } = character;
			let best = { score: scoreOf(ZIPF_OF_UNKNOWN, start + length), length, chinese: CHINESE.test(character) };
			const longest = Math.min(this.#longest, text.length - start);
			for (let length = 1; length <= longest; length++) {
				const word = text.slice(start, start + length);
				const zipf = this.#frequencyOf(word);
				if (zipf === undefined || !CHINESE.test(word)) continue;
				const score = scoreOf(zipf || ZIPF_OF_UNRANKED, start + length);
				if (score > best.score) best = { score, length, chinese: true };
			}
			splits[start] = best;
		}
		return splits;
	}
}
