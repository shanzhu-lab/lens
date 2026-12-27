import { describe, expect, it } from 'vitest';
import { markNear, marksOf } from './marks';

const split = () => [
	{ text: '米饭', start: 0, chinese: true },
	{ text: ' 3', start: 2, chinese: false },
	{ text: '元', start: 4, chinese: true }
];
const box = { x: 0, y: 0, width: 200, height: 40 };

describe('marksOf', () => {
	it('marks the Chinese words and leaves out what was hardly read', () => {
		const marks = marksOf(
			[
				{ text: '米饭 3元', box, confidence: 0.9 },
				{ text: '米饭 3元', box, confidence: 0.2 }
			],
			split
		);
		expect(marks.map(({ text }) => text)).toEqual(['米饭', '元']);
		expect(marks[0]!.box.x + marks[0]!.box.width).toBeLessThan(marks[1]!.box.x);
	});
});

describe('markNear', () => {
	const marks = [
		{ text: '米饭', box: { x: 0, y: 0, width: 50, height: 20 } },
		{ text: '元', box: { x: 60, y: 0, width: 20, height: 20 } }
	];

	it('finds the word under the finger or else the nearest one', () => {
		expect(markNear(marks, { x: 10, y: 10 }, 15)).toBe(0);
		expect(markNear(marks, { x: 57, y: 10 }, 15)).toBe(1);
		expect(markNear(marks, { x: 70, y: 90 }, 15)).toBeUndefined();
	});
});
