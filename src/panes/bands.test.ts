import { describe, expect, it } from 'vitest';
import type { Analysis } from '../grammar';
import type { Segment } from '../words';
import { bandsOf } from './bands';

function segmentsOf(...texts: string[]): Segment[] {
	let start = 0;
	return texts.map((text) => {
		const segment = { text, start, chinese: /\p{Script=Han}/u.test(text) };
		start += text.length;
		return segment;
	});
}

const never = (): Analysis => {
	throw new Error('Nothing is to be analyzed');
};

describe('bandsOf', () => {
	it('counts the Chinese words and not what stands between them', () => {
		const analysis: Analysis = {
			roles: [
				{ role: 'subject', start: 1, end: 2 },
				{ role: 'predicate', start: 2, end: 3 },
				{ role: 'subject', start: 4, end: 5 },
				{ role: 'predicate', start: 5, end: 6 }
			],
			phrases: []
		};
		expect(bandsOf(segmentsOf('  ', '他', '来', '，', '我', '走', '。'), () => analysis)).toEqual([
			{ role: 'subject', start: 0, end: 1, row: 0 },
			{ role: 'predicate', start: 1, end: 2, row: 0 },
			{ role: 'subject', start: 2, end: 3, row: 0 },
			{ role: 'predicate', start: 3, end: 4, row: 0 }
		]);
	});

	it('puts a phrase below the roles of its words', () => {
		const analysis: Analysis = {
			roles: [
				{ role: 'subject', start: 0, end: 1 },
				{ role: 'predicate', start: 1, end: 2 },
				{ role: 'predicate', start: 2, end: 3 },
				{ role: 'object', start: 3, end: 4 }
			],
			phrases: [{ role: 'object', start: 2, end: 4 }]
		};
		expect(bandsOf(segmentsOf('我', '喜欢', '看', '书'), () => analysis).at(-1)).toEqual({
			role: 'object',
			start: 2,
			end: 4,
			row: 1
		});
	});

	it('has none for a word alone, whatever stands around it', () => {
		expect(bandsOf(segmentsOf(' ', '看书', '。'), never)).toEqual([]);
		expect(bandsOf([], never)).toEqual([]);
	});
});
