import { describe, expect, it } from 'vitest';
import type { Segment } from '../words';
import { placeOfChange } from './writing';

function segmentsOf(...texts: string[]): Segment[] {
	let start = 0;
	return texts.map((text) => {
		const segment = { text, start, chinese: /\p{Script=Han}/u.test(text) };
		start += text.length;
		return segment;
	});
}

describe('placeOfChange', () => {
	it('is the word that is typed', () => {
		expect(placeOfChange('', segmentsOf('银'))).toBe(0);
		expect(placeOfChange('银', segmentsOf('银行'))).toBe(0);
		expect(placeOfChange('银行', segmentsOf('银行', '行'))).toBe(1);
	});

	it('is the first word of a text that is pasted', () => {
		expect(placeOfChange('', segmentsOf('银行', '行长'))).toBe(0);
		expect(placeOfChange('', segmentsOf('ABC ', '银行', '行长'))).toBe(0);
	});

	it('is the word that is changed in the middle', () => {
		expect(placeOfChange('银行后面', segmentsOf('银行', '里', '后面'))).toBe(1);
	});

	it('stays on the word before what is no word', () => {
		expect(placeOfChange('银行', segmentsOf('银行', "xing'zh"))).toBe(0);
		expect(placeOfChange('银行后面', segmentsOf('银行'))).toBe(0);
	});

	it('is none in a text without a Chinese word', () => {
		expect(placeOfChange('银', [])).toBeUndefined();
		expect(placeOfChange('', segmentsOf('abc'))).toBeUndefined();
	});
});
