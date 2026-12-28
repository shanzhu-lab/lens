import { describe, expect, it } from 'vitest';
import type { Segment } from '../words';
import { placeOfChange, sentenceAt, sentencesOf, textIn, wordAt } from './writing';

function segmentsOf(...texts: string[]): Segment[] {
	let start = 0;
	return texts.map((text) => {
		const segment = { text, start, chinese: /\p{Script=Han}/u.test(text) };
		start += text.length;
		return segment;
	});
}

describe('placeOfChange', () => {
	it('is where something is typed', () => {
		expect(placeOfChange('', '银')).toBe(0);
		expect(placeOfChange('银行', '银行里')).toBe(2);
		expect(placeOfChange('银行后面', '银行里后面')).toBe(2);
	});

	it('is where something is deleted', () => {
		expect(placeOfChange('银行后面', '银行')).toBe(2);
		expect(placeOfChange('银行', '')).toBe(0);
	});
});

describe('sentencesOf', () => {
	it('are those with Chinese characters', () => {
		const text = '山竹很好吃。OK! \n宫保鸡丁 38';
		expect(sentencesOf(text).map(({ start, end }) => text.slice(start, end))).toEqual(['山竹很好吃。', '宫保鸡丁 38']);
	});
});

describe('sentenceAt', () => {
	const at = (text: string, place: number) => {
		const run = sentenceAt(text, place);
		return run && text.slice(run.start, run.end);
	};

	it('is a word that stands alone', () => {
		expect(at('银行', 0)).toBe('银行');
		expect(at('银行', 2)).toBe('银行');
	});

	it('is the sentence around the place, with the marks at its end', () => {
		const text = '山竹很好吃。我买了一本书！他说：“你好！”';
		expect(at(text, 0)).toBe('山竹很好吃。');
		expect(at(text, 5)).toBe('山竹很好吃。');
		expect(at(text, 6)).toBe('我买了一本书！');
		expect(at(text, text.length)).toBe('他说：“你好！”');
	});

	it('ends with its line', () => {
		expect(at('宫保鸡丁\n麻婆豆腐', 2)).toBe('宫保鸡丁');
		expect(at('宫保鸡丁\n\n  麻婆豆腐', 8)).toBe('麻婆豆腐');
	});

	it('stays on the sentence before what is no Chinese', () => {
		expect(at('山竹很好吃。ABC', 7)).toBe('山竹很好吃。');
		expect(at('ABC\n山竹很好吃', 0)).toBe('山竹很好吃');
	});

	it('is none in a text without Chinese', () => {
		expect(at('', 0)).toBeUndefined();
		expect(at('ABC. 123', 2)).toBeUndefined();
	});
});

describe('wordAt', () => {
	it('is the word around the place', () => {
		const segments = segmentsOf('山竹', '很', '好吃', '。');
		expect([0, 1, 2, 3, 4, 5].map((place) => wordAt(segments, place))).toEqual([0, 0, 1, 2, 2, 2]);
	});

	it('is the first word in what stands before it', () => {
		expect(wordAt(segmentsOf('ABC ', '银行', '行长'), 0)).toBe(0);
	});
});

describe('textIn', () => {
	it('goes on in the next line', () => {
		expect(textIn('今天天气\n  很好。', { start: 2, end: 9 })).toBe('天气很好');
	});
});
