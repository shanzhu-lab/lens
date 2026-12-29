import type { Character } from '../character';

/** A piece of Guder's prose. A character that leads to an entry has it as its target. */
export interface Prose {
	kind: 'text' | 'pinyin' | 'glyph';
	text: string;
	target: Character | undefined;
}

const TOKEN =
	/(?<pinyin>(?<![a-zA-Z\u00c0-\u024f])\/[a-zA-Z\u00c0-\u024f\p{M}\u1e00-\u1eff\u00b7\u2019'-]{1,24}\/)|(?<glyph>\p{Script=Han})/gu;

/** The pieces of a text of Guder's, which together are the whole text. A glyph leads to the character `targetOf` finds. */
export function proseOf(text: string, targetOf: (glyph: string) => Character | undefined): Prose[] {
	const pieces: Prose[] = [];
	let end = 0;
	for (const match of text.matchAll(TOKEN)) {
		const [found] = match;
		if (match.index > end) pieces.push({ kind: 'text', text: text.slice(end, match.index), target: undefined });
		if (match.groups?.['glyph']) {
			pieces.push({ kind: 'glyph', text: found, target: targetOf(found) });
		} else {
			pieces.push({ kind: 'pinyin', text: found, target: undefined });
		}
		end = match.index + found.length;
	}
	if (end < text.length) pieces.push({ kind: 'text', text: text.slice(end), target: undefined });
	return pieces;
}
