import type { Reading } from './guder';
import { withoutNumbers } from './numbers';

/** A meaning of a character with the readings that have it, or with a label in their place where it is what the character first meant. */
export interface Sense {
	pinyin: string[];
	label: string | undefined;
	gloss: string | undefined;
}

/** What a character first meant, at the end of a gloss, as in "vermischen; ursprünglich wohl: Flutwelle". */
const FIRST = /; (ursprünglich(?: wohl| auch| evtl\.)?|wohl ursprünglich|einst): (.+)$/;

/**
 * The meanings of a character's readings.
 * Readings with the same meaning share it.
 * What the character first meant is a meaning of its own, given once, after the last reading that has it.
 */
export function sensesOf(readings: Reading[]): Sense[] {
	const glosses = readings.map(({ pinyin, gloss }) => {
		const text = withoutNumbers(gloss ?? '');
		return { pinyin, today: text.replace(FIRST, ''), first: FIRST.exec(text)?.[0] };
	});
	return [...new Set(glosses.map(({ today }) => today))].flatMap((today) => {
		const shared = glosses.filter((gloss) => gloss.today === today);
		const firsts = [...new Set(shared.map(({ first }) => first))]
			.filter((first) => first !== undefined)
			.filter((first) => glosses.findLast((gloss) => gloss.first === first)?.today === today);
		return [
			{ pinyin: shared.map(({ pinyin }) => pinyin), label: undefined, gloss: today || undefined },
			...firsts.map(firstSense)
		];
	});
}

function firstSense(first: string): Sense {
	const [, label = '', meaning = ''] = FIRST.exec(first) ?? [];
	const hedge = /wohl|auch|evtl\./.exec(label)?.[0];
	return {
		pinyin: [],
		label: label === 'einst' ? label : 'urspr.',
		gloss: hedge ? `${hedge} ${meaning}` : meaning
	};
}
