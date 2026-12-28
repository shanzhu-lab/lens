import type { Analysis, Group, Role } from '../grammar';
import type { Segment } from '../words';
import type { Run } from './writing';

/** A role under Chinese words in a row, from the place of the first up to the one before `end`. */
export interface Band {
	role: Role;
	start: number;
	end: number;
	/** 0 right under the words, 1 below that for a phrase over the roles of its own words. */
	row: number;
}

/** The bands under the Chinese words of a split text. A word alone has none, as it is no sentence. */
export function bandsOf(segments: Segment[], analyze: (segments: Segment[]) => Analysis): Band[] {
	const wordsBefore = (end: number) => segments.slice(0, end).filter(({ chinese }) => chinese).length;
	if (wordsBefore(segments.length) < 2) return [];
	const { roles, phrases } = analyze(segments);
	return [roles, phrases].flatMap((groups, row) =>
		groups.map(({ role, start, end }: Group) => ({ role, start: wordsBefore(start), end: wordsBefore(end), row }))
	);
}

/** How many rows some bands take. */
export function rowsOf(bands: Band[]): number {
	return Math.max(0, ...bands.map(({ row }) => row + 1));
}

/** A split text and the bands under its Chinese words. */
export interface Sentence {
	segments: Segment[];
	bands: Band[];
}

/** A role over some characters of a text. */
export interface Part extends Run {
	role: Role;
}

/** The roles of the words in a sentence, over its characters. Those of whole phrases are left out. */
export function partsOf({ segments, bands }: Sentence): Part[] {
	const words = segments.filter(({ chinese }) => chinese);
	return bands
		.filter(({ row }) => row === 0)
		.map(({ role, start, end }) => {
			const last = words[end - 1]!;
			return { role, start: words[start]!.start, end: last.start + last.text.length };
		});
}

/** A part of a sentence: a segment, with its place among the Chinese words if it is one, or a band and all that is over it. */
export type Stretch =
	| { text: string; place: number | undefined; role?: never; over?: never }
	| { text?: never; place?: never; role: Role; over: Stretch[] };

/** The stretches of a sentence in order. Those over a band of a lower row hold those over the bands above it. */
export function stretchesOf({ segments, bands }: Sentence): Stretch[] {
	let words = 0;
	const placed = segments.map(({ text, chinese }) => ({ text, place: chinese ? words++ : undefined }));
	return stretchesAbove(rowsOf(bands), placed, bands);
}

/** The stretches of segments in a row, over the bands of the rows above one. */
function stretchesAbove(row: number, placed: { text: string; place: number | undefined }[], bands: Band[]): Stretch[] {
	if (row === 0) return placed;
	const stretches: Stretch[] = [];
	let rest = placed;
	for (const { role, start, end } of bands.filter((band) => band.row === row - 1)) {
		const from = rest.findIndex(({ place }) => place === start);
		if (from < 0) continue;
		const to = rest.findIndex(({ place }) => place === end - 1) + 1;
		if (to <= from) throw new Error(`The ${role} from word ${start} to ${end} crosses another band`);
		stretches.push(...stretchesAbove(row - 1, rest.slice(0, from), bands));
		stretches.push({ role, over: stretchesAbove(row - 1, rest.slice(from, to), bands) });
		rest = rest.slice(to);
	}
	return [...stretches, ...stretchesAbove(row - 1, rest, bands)];
}
