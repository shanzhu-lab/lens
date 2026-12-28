import { describe, expect, it } from 'vitest';
import type { Piece } from '../ocr';
import { textUnder } from './paint';
import type { Point } from './view';

function piece(text: string, x: number, y: number, width: number, height: number, confidence = 1): Piece {
	return { text, box: { x, y, width, height }, confidence };
}

function line(...points: [x: number, y: number][]): Point[] {
	return points.map(([x, y]) => ({ x, y }));
}

function textsUnder(pieces: Piece[], painted: Point[], scale = 1): string[] {
	return textUnder(pieces, painted, scale).split(/ +/).filter(Boolean);
}

const sign = [piece('请勿吸烟', 0, 0, 170, 40)];
const page = [
	piece('春眠不觉晓处处闻啼鸟', 0, 0, 143, 12),
	piece('夜来风雨声花落知多少', 0, 16, 143, 12),
	piece('床前明月光疑是地上霜', 0, 32, 143, 12)
];

describe('textUnder', () => {
	it('takes the characters a line runs over, in either direction', () => {
		expect(textsUnder(sign, line([30, 20], [105, 20]))).toEqual(['请勿吸']);
		expect(textsUnder(sign, line([105, 20], [30, 20]))).toEqual(['请勿吸']);
	});

	it('leaves out a character that is touched at its edge', () => {
		expect(textsUnder(sign, line([41, 20], [93, 20]))).toEqual(['勿']);
	});

	it('takes the one character a short line is on', () => {
		expect(textsUnder(sign, line([60, 15], [64, 24]))).toEqual(['勿']);
	});

	it('stays with the row it follows when it sways into the next one', () => {
		const swaying = line([5, 6], [40, 8], [55, 20], [70, 20], [85, 8], [135, 5]);
		expect(textsUnder(page, swaying)).toEqual(['春眠不觉晓处处闻啼鸟']);
	});

	it('stays with the row it follows when it ends in the next one', () => {
		expect(textsUnder(page, line([5, 6], [120, 8], [137, 18]))).toEqual(['春眠不觉晓处处闻啼鸟']);
	});

	it('takes the row a line is nearest to when it runs between two', () => {
		expect(textsUnder(page, line([5, 13], [137, 13]))).toEqual(['春眠不觉晓处处闻啼鸟']);
		expect(textsUnder(page, line([5, 15], [137, 15]))).toEqual(['夜来风雨声花落知多少']);
	});

	it('joins two rows that are painted one after the other where one wraps into the other', () => {
		const wrapping = line([110, 6], [138, 6], [138, 14], [5, 14], [5, 22], [32, 22]);
		const [first] = textsUnder(page.slice(0, 2), wrapping, 4);
		expect(first).toMatch(/鸟夜/);
	});

	it('takes one character of each row a line crosses', () => {
		const rows = [piece('米饭', 0, 0, 90, 40), piece('面条', 0, 60, 90, 40), piece('包子', 0, 120, 90, 40)];
		expect(textsUnder(rows, line([65, 5], [65, 155]))).toEqual(['饭', '条', '子']);
	});

	it('takes the pieces side by side, however short, and what is far apart too', () => {
		const spaced = [piece('鱼', 0, 0, 12, 12), piece('香', 18, 1, 12, 12), piece('肉', 36, 0, 12, 12)];
		expect(textsUnder([...spaced, piece('元', 300, 0, 12, 12)], line([2, 6], [310, 6]))).toEqual(['鱼香肉元']);
	});

	it('follows a column from top to bottom', () => {
		const columns = [piece('春眠不觉晓', 60, 0, 40, 210), piece('处处闻啼鸟', 0, 0, 40, 210)];
		expect(textsUnder(columns, line([80, 50], [78, 145]))).toEqual(['眠不觉']);
	});

	it('leaves a space for what is skipped, so that the characters around it are not joined', () => {
		const around = line([10, 20], [35, 20], [35, 90], [150, 90], [150, 20], [160, 20]);
		const rows = [...sign, piece('禁止停车', 0, 70, 170, 40)];
		expect(textsUnder(rows, around)).toEqual(['请', '烟禁止停车']);
	});

	it('judges by the size on the screen', () => {
		const swaying = line([5, 6], [40, 6], [40, 22], [100, 22], [100, 6], [135, 6]);
		expect(textsUnder(page, swaying, 4).length).toBeGreaterThan(1);
	});

	it('takes nothing beside the text or from what was hardly read', () => {
		expect(textsUnder(sign, line([0, 80], [170, 80]))).toEqual([]);
		expect(textsUnder([piece('请勿吸烟', 0, 0, 170, 40, 0.2)], line([5, 20], [165, 20]))).toEqual([]);
		expect(textsUnder([], line([5, 20], [165, 20]))).toEqual([]);
	});
});
