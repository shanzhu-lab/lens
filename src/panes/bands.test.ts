import { describe, expect, it } from 'vitest';
import type { Analysis } from '../grammar';
import type { Segment } from '../words';
import { bandsOf, partsOf, stretchesOf, type Band, type Stretch } from './bands';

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

describe('partsOf', () => {
	it('gives the roles over the characters, without those of phrases', () => {
		const bands: Band[] = [
			{ role: 'subject', start: 0, end: 1, row: 0 },
			{ role: 'predicate', start: 1, end: 3, row: 0 },
			{ role: 'object', start: 1, end: 3, row: 1 }
		];
		expect(partsOf({ segments: segmentsOf('ABC ', '山竹', '，', '很', '好吃', '。'), bands })).toEqual([
			{ role: 'subject', start: 4, end: 6 },
			{ role: 'predicate', start: 7, end: 10 }
		]);
	});
});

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

describe('stretchesOf', () => {
	const written = (stretches: Stretch[]): string =>
		stretches
			.map(({ text, place, role, over }) =>
				role ? `[${written(over)} ${role}]` : place === undefined ? text : `${text}${place}`
			)
			.join('');
	const lay = (texts: string[], bands: Band[]) => written(stretchesOf({ segments: segmentsOf(...texts), bands }));

	it('gives the Chinese words their places and keeps what stands between them', () => {
		expect(lay(['“', '看书', '”', '，', '好', '。'], [])).toBe('“看书0”，好1。');
		expect(lay([], [])).toBe('');
	});

	it('holds the words over each band, with what stands between them', () => {
		const bands: Band[] = [
			{ role: 'subject', start: 0, end: 1, row: 0 },
			{ role: 'object', start: 2, end: 4, row: 0 }
		];
		expect(lay(['我', '喝', '茶', '、', '咖啡', '。'], bands)).toBe('[我0 subject]喝1[茶2、咖啡3 object]。');
	});

	it('holds the bands over a phrase', () => {
		const bands: Band[] = [
			{ role: 'subject', start: 0, end: 1, row: 0 },
			{ role: 'predicate', start: 1, end: 2, row: 0 },
			{ role: 'predicate', start: 2, end: 3, row: 0 },
			{ role: 'object', start: 3, end: 4, row: 0 },
			{ role: 'object', start: 2, end: 4, row: 1 }
		];
		expect(lay(['我', '喜欢', '看', '书', '。'], bands)).toBe(
			'[我0 subject][喜欢1 predicate][[看2 predicate][书3 object] object]。'
		);
	});

	it('refuses bands that cross', () => {
		const bands: Band[] = [
			{ role: 'object', start: 0, end: 2, row: 0 },
			{ role: 'object', start: 1, end: 3, row: 1 }
		];
		expect(() => lay(['看', '书', '去'], bands)).toThrow('crosses');
	});
});
