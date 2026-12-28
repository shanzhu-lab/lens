import type { Analysis, Group, Role } from '../grammar';
import type { Segment } from '../words';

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
