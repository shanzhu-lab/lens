import { describe, expect, it } from 'vitest';
import { enlarge, fill, move, place, shown, whole } from './view';

const picture = { width: 1000, height: 500 };
const pane = { width: 400, height: 400 };

describe('a view', () => {
	it('starts with the whole picture in the middle of the pane', () => {
		expect(place(whole(picture), picture, pane)).toEqual({ scale: 0.4, left: 0, top: 100 });
		expect(place(whole(picture), picture, { width: 1000, height: 250 })).toEqual({ scale: 0.5, left: 250, top: 0 });
	});

	it('keeps what is between two fingers there while they spread', () => {
		const before = [
			{ x: 100, y: 200 },
			{ x: 200, y: 200 }
		];
		const after = [
			{ x: 50, y: 200 },
			{ x: 250, y: 200 }
		];
		const at = ({ scale, left }: { scale: number; left: number }) => (150 - left) / scale;
		const view = move(whole(picture), picture, pane, before, after);
		expect(view.zoom).toBe(2);
		expect(at(place(view, picture, pane))).toBeCloseTo(at(place(whole(picture), picture, pane)));
	});

	it('keeps what is at a point there while it is enlarged', () => {
		const at = ({ scale, left }: { scale: number; left: number }) => (150 - left) / scale;
		const view = enlarge(whole(picture), picture, pane, { x: 150, y: 200 }, 3);
		expect(view.zoom).toBe(3);
		expect(at(place(view, picture, pane))).toBeCloseTo(at(place(whole(picture), picture, pane)));
		expect(enlarge(view, picture, pane, { x: 150, y: 200 }, 0.01)).toEqual(whole(picture));
	});

	it('shows the middle of a picture that fills the pane', () => {
		const phone = { width: 400, height: 300 };
		const upright = { width: 2160, height: 3840 };
		const view = { ...whole(upright), zoom: fill(upright, phone) };
		expect(shown(view, upright, phone)).toEqual({
			x: 0,
			y: 1110,
			width: expect.closeTo(2160),
			height: expect.closeTo(1620)
		});
		expect(place(view, upright, phone).left).toBeCloseTo(0);
	});

	it('shows no more than the picture', () => {
		expect(shown(whole(picture), picture, pane)).toEqual({ x: 0, y: 0, ...picture });
		expect(fill(picture, { width: 200, height: 100 })).toBe(1);
	});

	it('does not leave the picture', () => {
		const view = move({ ...whole(picture), zoom: 4 }, picture, pane, [{ x: 0, y: 0 }], [{ x: 9000, y: 9000 }]);
		const { left, top } = place(view, picture, pane);
		expect(left).toBeCloseTo(0);
		expect(top).toBeCloseTo(0);
	});

	it('is never smaller than the pane', () => {
		const apart = [
			{ x: 0, y: 0 },
			{ x: 400, y: 0 }
		];
		const together = [
			{ x: 190, y: 0 },
			{ x: 210, y: 0 }
		];
		expect(move(whole(picture), picture, pane, apart, together)).toEqual(whole(picture));
	});
});
