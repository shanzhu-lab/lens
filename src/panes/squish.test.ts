import { expect, test } from 'vitest';
import { squishFrom, transformOf } from './squish';

const scales = (right: number, down: number) => {
	const [xx, , , yy] = transformOf(squishFrom(right, down), 1).split('matrix(')[1]!.split(', ').map(Number);
	return { across: xx!, down: yy! };
};

test('a button that is not pressed is not deformed', () => {
	expect(transformOf([0, 0, 0, 0, 0], 0)).toMatch(/matrix\(1\.0000, -?0\.0000, -?0\.0000, 1\.0000, 0, 0\)$/);
});

test('a press from the side makes it narrower and not flatter', () => {
	const { across, down } = scales(1, 0);
	expect(across).toBeLessThan(0.85);
	expect(down).toBeGreaterThan(across);
});

test('a press from above makes it flatter and wider', () => {
	const { across, down } = scales(0, -1);
	expect(down).toBeLessThan(0.7);
	expect(across).toBeGreaterThan(1);
});

test('both sides give way alike', () => {
	expect(scales(-1, 0)).toEqual(scales(1, 0));
});

test('it is pushed away from the press', () => {
	expect(transformOf(squishFrom(1, 0), 1)).toMatch(/^translate\(-/);
	expect(transformOf(squishFrom(-1, 0), 1)).toMatch(/^translate\(\d/);
});
