import { describe, expect, it } from 'vitest';
import { inReadingOrder, locate, type Piece } from './pieces';

function piece(text: string, x: number, y: number, width: number, height: number): Piece {
	return { text, box: { x, y, width, height }, confidence: 1 };
}

function texts(pieces: Piece[]): string[] {
	return inReadingOrder(pieces).map(({ text }) => text);
}

describe('inReadingOrder', () => {
	it('reads rows from top to bottom and each from left to right', () => {
		const dish = piece('宫保鸡丁', 0, 4, 160, 40);
		const price = piece('38元', 300, 0, 60, 30);
		const next = piece('米饭', 0, 60, 80, 40);
		expect(texts([next, price, dish])).toEqual(['宫保鸡丁', '38元', '米饭']);
	});

	it('reads columns from right to left when most pieces are vertical', () => {
		const right = piece('春眠不觉晓', 200, 0, 40, 200);
		const left = piece('处处闻啼鸟', 100, 0, 40, 200);
		const seal = piece('印', 0, 180, 40, 40);
		expect(texts([seal, left, right])).toEqual(['春眠不觉晓', '处处闻啼鸟', '印']);
	});

	it('takes a tall box around a single character for a row', () => {
		const upper = piece('一', 0, 0, 20, 40);
		const lower = piece('中', 100, 100, 20, 40);
		expect(texts([lower, upper])).toEqual(['一', '中']);
	});
});

describe('locate', () => {
	it('divides a row along its width, without the margins', () => {
		expect(locate(piece('请勿吸烟', 10, 5, 450, 100), 2, 4)).toEqual({ x: 235, y: 5, width: 200, height: 100 });
	});

	it('divides a column along its height, without the margins', () => {
		expect(locate(piece('请勿吸烟', 10, 5, 100, 450), 0, 2)).toEqual({ x: 10, y: 30, width: 100, height: 200 });
	});

	it('counts digits narrower than Chinese characters', () => {
		const yuan = locate(piece('38元', 0, 0, 260, 100), 2, 3);
		expect(yuan.x).toBeCloseTo(135);
		expect(yuan.width).toBeCloseTo(100);
	});

	it('rejects a range outside the text', () => {
		expect(() => locate(piece('元', 0, 0, 10, 10), 0, 2)).toThrow(RangeError);
		expect(() => locate(piece('元', 0, 0, 10, 10), 1, 1)).toThrow(RangeError);
	});
});
