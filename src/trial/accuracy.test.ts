import { describe, expect, it } from 'vitest';
import { compare } from './accuracy';

describe('compare', () => {
	it('counts wrong, missing and added characters as errors', () => {
		expect(compare('请勿吸烟', '请勿吸烟')).toEqual({ total: 4, correct: 4 });
		expect(compare('请勿吸烟', '请匆吸烟')).toEqual({ total: 4, correct: 3 });
		expect(compare('请勿吸烟', '请吸烟')).toEqual({ total: 4, correct: 3 });
		expect(compare('请勿吸烟', '请勿吸烟口')).toEqual({ total: 4, correct: 3 });
	});

	it('does not go below none', () => {
		expect(compare('米', '宫保鸡丁')).toEqual({ total: 1, correct: 0 });
	});

	it('ignores spaces, line breaks and the width of letters', () => {
		expect(compare('宫保鸡丁\n38元', '宫保鸡丁 ３８元')).toEqual({ total: 7, correct: 7 });
	});

	it('rejects an empty text', () => {
		expect(() => compare(' \n', '米')).toThrow();
	});
});
