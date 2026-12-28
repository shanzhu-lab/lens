import { describe, expect, it } from 'vitest';
import { onTrackpad } from './trackpad';

function follow() {
	const element = new EventTarget() as HTMLElement;
	const factors: number[] = [];
	const scrolls: number[][] = [];
	const end = onTrackpad(element, {
		pinch: (_, factor) => factors.push(factor),
		scroll: (across, down) => scrolls.push([across, down])
	});
	const send = (type: string, values: object) => {
		const event = Object.assign(new Event(type, { cancelable: true }), values);
		element.dispatchEvent(event);
		return event;
	};
	return { factors, scrolls, end, send };
}

describe('onTrackpad', () => {
	it('takes a wheel with the Control key as a pinch, and any other as a scroll', () => {
		const { factors, scrolls, send } = follow();
		const event = send('wheel', { ctrlKey: true, deltaX: 0, deltaY: -100 * Math.log(2) });
		send('wheel', { ctrlKey: false, deltaX: 3, deltaY: 4 });
		expect(factors).toEqual([expect.closeTo(2)]);
		expect(scrolls).toEqual([[3, 4]]);
		expect(event.defaultPrevented).toBe(true);
	});

	it('gives the steps of a pinch in Safari, whose scale counts from its start', () => {
		const { factors, send } = follow();
		send('gesturestart', { scale: 1 });
		send('gesturechange', { scale: 2 });
		send('gesturechange', { scale: 3 });
		send('gesturestart', { scale: 1 });
		send('gesturechange', { scale: 0.5 });
		expect(factors).toEqual([2, 1.5, 0.5]);
	});

	it('leaves the pinches of fingers on a touchscreen out', () => {
		const { factors, send } = follow();
		send('touchstart', { touches: [{}, {}] });
		send('gesturestart', { scale: 1 });
		send('gesturechange', { scale: 2 });
		send('touchend', { touches: [] });
		send('gesturestart', { scale: 1 });
		send('gesturechange', { scale: 3 });
		expect(factors).toEqual([3]);
	});

	it('stops when it is ended', () => {
		const { scrolls, end, send } = follow();
		end();
		send('wheel', { ctrlKey: false, deltaX: 3, deltaY: 4 });
		expect(scrolls).toEqual([]);
	});
});
