import type { Segment } from '../words';

/**
 * The place, among the Chinese words of a text, of the word the text was changed in.
 * A change outside a word belongs to the word before it, or to the first one.
 */
export function placeOfChange(before: string, after: Segment[]): number | undefined {
	const text = after.map((segment) => segment.text).join('');
	let same = 0;
	while (same < before.length && same < text.length && before[same] === text[same]) same += 1;
	const words = after.filter(({ chinese }) => chinese);
	if (words.length === 0) return undefined;
	return Math.max(
		0,
		words.findLastIndex(({ start }) => start <= same)
	);
}
