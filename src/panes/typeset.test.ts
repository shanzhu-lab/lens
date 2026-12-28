import { describe, expect, it } from 'vitest';
import { inLines, letterAt, lettersOf } from './typeset';
import type { Point } from './view';
import type { Run } from './writing';

const TEXT = '山竹很好\n吃𠀀 了';
const SIZE = { width: 10, height: 20 };

function areaOf({ start }: Run) {
	const line = start > 4 ? 1 : 0;
	return { x: SIZE.width * (line ? start - 5 : start), y: SIZE.height * line, ...SIZE };
}

function at(point: Point): string | undefined {
	const letter = letterAt(lettersOf(TEXT), point, areaOf);
	return letter && TEXT.slice(letter.start, letter.end);
}

describe('lettersOf', () => {
	it('leaves out blanks and keeps a character of two code units whole', () => {
		expect(lettersOf(TEXT).map(({ start, end }) => TEXT.slice(start, end))).toEqual([...'山竹很好吃𠀀了']);
	});
});

describe('letterAt', () => {
	it('is the letter under the point', () => {
		expect(at({ x: 5, y: 10 })).toBe('山');
		expect(at({ x: 25, y: 19 })).toBe('很');
		expect(at({ x: 15, y: 21 })).toBe('𠀀');
	});

	it('is the last letter before a point beside the lines or below them', () => {
		expect(at({ x: 90, y: 10 })).toBe('好');
		expect(at({ x: 35, y: 30 })).toBe('𠀀');
		expect(at({ x: 5, y: 200 })).toBe('了');
	});

	it('is the first letter above the lines', () => {
		expect(at({ x: 50, y: -5 })).toBe('山');
	});

	it('is none in a text without letters', () => {
		expect(letterAt([], { x: 0, y: 0 }, areaOf)).toBeUndefined();
	});
});

describe('inLines', () => {
	it('joins the areas in a line and leaves out empty ones', () => {
		const areas = [
			{ x: 50, y: 0, width: 20, height: 20 },
			{ x: 70, y: 2, width: 10, height: 18 },
			{ x: 0, y: 30, width: 0, height: 20 },
			{ x: 0, y: 30, width: 40, height: 20 }
		];
		expect(inLines(areas)).toEqual([
			{ x: 50, y: 0, width: 30, height: 20 },
			{ x: 0, y: 30, width: 40, height: 20 }
		]);
	});
});
