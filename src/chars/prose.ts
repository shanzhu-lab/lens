import type { Character } from '../character';

/** A piece of Guder's prose. A character or a number that leads to an entry has it as its target. */
export interface Prose {
	kind: 'text' | 'pinyin' | 'glyph' | 'number';
	text: string;
	target: Character | undefined;
}

/** Finds the character a glyph or one of Guder's numbers leads to. */
export interface Targets {
	glyph: (glyph: string) => Character | undefined;
	rank: (rank: number) => Character | undefined;
}

const TOKEN =
	/(?<number>Nr[.,]\s?(?<rank>\d+))|(?<pinyin>(?<![a-zA-Z\u00c0-\u024f])\/[a-zA-Z\u00c0-\u024f\p{M}\u1e00-\u1eff\u00b7\u2019'-]{1,24}\/)|(?<glyph>\p{Script=Han})/gu;

/** The pieces of a text of Guder's, which together are the whole text. */
export function proseOf(text: string, targets: Targets): Prose[] {
	const pieces: Prose[] = [];
	let end = 0;
	for (const match of text.matchAll(TOKEN)) {
		const [found] = match;
		if (match.index > end) pieces.push({ kind: 'text', text: text.slice(end, match.index), target: undefined });
		if (match.groups?.['number']) {
			pieces.push({ kind: 'number', text: found, target: targets.rank(Number(match.groups['rank'])) });
		} else if (match.groups?.['glyph']) {
			pieces.push({ kind: 'glyph', text: found, target: targets.glyph(found) });
		} else {
			pieces.push({ kind: 'pinyin', text: found, target: undefined });
		}
		end = match.index + found.length;
	}
	if (end < text.length) pieces.push({ kind: 'text', text: text.slice(end), target: undefined });
	return pieces;
}
