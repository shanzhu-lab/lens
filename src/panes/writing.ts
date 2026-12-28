import { CHINESE, type Segment } from '../words';

/** Characters of a text in a row, from the one at `start` up to the one before `end`. */
export interface Run {
	start: number;
	end: number;
}

const SENTENCE = /[^\s。！？!?][^。！？!?\n]*[。！？!?]*[”’」』）]*/gu;

/** The first place where two texts differ, which is where one was changed into the other. */
export function placeOfChange(before: string, after: string): number {
	let same = 0;
	while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
	return same;
}

/** The sentences of a text with Chinese characters in them. Each ends with its line at the latest. */
export function sentencesOf(text: string): Run[] {
	return [...text.matchAll(SENTENCE)]
		.filter(([sentence]) => CHINESE.test(sentence))
		.map(({ 0: sentence, index }) => ({ start: index, end: index + sentence.length }));
}

/** The sentence at a place of a text. A place outside them belongs to the one before it, or to the first one. */
export function sentenceAt(text: string, place: number): Run | undefined {
	const sentences = sentencesOf(text);
	return sentences.findLast(({ start }) => start <= place) ?? sentences[0];
}

/** Which of the Chinese words is at a place. A place outside them belongs to the one before it, or to the first one. */
export function wordAt(segments: Segment[], place: number): number {
	const words = segments.filter(({ chinese }) => chinese);
	return Math.max(
		0,
		words.findLastIndex(({ start }) => start <= place)
	);
}

/** The text of a run. One over several lines is read as if it were on one, as a sentence can go on in the next line. */
export function textIn(text: string, { start, end }: Run): string {
	return text.slice(start, end).replace(/\s*\n\s*/g, '');
}
