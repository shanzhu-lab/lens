import { describe, expect, it } from 'vitest';
import { onFingers, type FingerGestures } from './fingers';
import type { Point } from './view';

const LEFT = 100;
const TOP = 50;

function follow({ draws = true } = {}) {
	const element = Object.assign(new EventTarget(), {
		getBoundingClientRect: () => ({ left: LEFT, top: TOP }),
		setPointerCapture: () => undefined
	}) as unknown as HTMLElement;
	const told: unknown[] = [];
	const pen: FingerGestures['pen'] = {
		draw: (line) => told.push(['draw', line.map(({ x, y }) => [x, y])]),
		lift: () => told.push('lift'),
		drop: () => told.push('drop')
	};
	const end = onFingers(element, {
		pen: draws ? pen : undefined,
		move: (before, after) => told.push(['move', before.length, after.at(-1)]),
		tap: (_, at) => told.push(['tap', at])
	});
	const send = (type: string, { x, y }: Point, pointerId = 1) => {
		const values = { pointerId, clientX: LEFT + x, clientY: TOP + y, button: 0, buttons: 1 };
		element.dispatchEvent(Object.assign(new Event(type), values));
	};
	return { told, end, send };
}

describe('onFingers', () => {
	it('takes a press that hardly moves as a tap', () => {
		const { told, send } = follow();
		send('pointerdown', { x: 10, y: 10 });
		send('pointermove', { x: 12, y: 10 });
		send('pointerup', { x: 12, y: 10 });
		send('click', { x: 12, y: 10 });
		expect(told).toEqual([['tap', { x: 12, y: 10 }]]);
	});

	it('draws a line with one finger, which is no tap', () => {
		const { told, send } = follow();
		send('pointerdown', { x: 10, y: 10 });
		send('pointermove', { x: 30, y: 10 });
		send('pointerup', { x: 30, y: 10 });
		send('click', { x: 30, y: 10 });
		expect(told).toEqual([
			[
				'draw',
				[
					[10, 10],
					[30, 10]
				]
			],
			'lift'
		]);
	});

	it('moves with one finger if there is nothing to draw with', () => {
		const { told, send } = follow({ draws: false });
		send('pointerdown', { x: 10, y: 10 });
		send('pointermove', { x: 30, y: 10 });
		expect(told).toEqual([['move', 1, { x: 30, y: 10 }]]);
	});

	it('gives the line up for a second finger, and moves with both', () => {
		const { told, send } = follow();
		send('pointerdown', { x: 10, y: 10 });
		send('pointermove', { x: 30, y: 10 });
		send('pointerdown', { x: 60, y: 10 }, 2);
		send('pointermove', { x: 60, y: 40 }, 2);
		send('pointerup', { x: 60, y: 40 }, 2);
		send('pointerup', { x: 30, y: 10 });
		expect(told.slice(1)).toEqual(['drop', ['move', 2, { x: 60, y: 40 }]]);
	});

	it('gives the line up if the system takes over', () => {
		const { told, send } = follow();
		send('pointerdown', { x: 10, y: 10 });
		send('pointermove', { x: 30, y: 10 });
		send('pointercancel', { x: 30, y: 10 });
		expect(told.at(-1)).toBe('drop');
	});

	it('stops when it is ended', () => {
		const { told, end, send } = follow();
		end();
		send('pointerdown', { x: 10, y: 10 });
		send('click', { x: 10, y: 10 });
		expect(told).toEqual([]);
	});
});
