import { describe, expect, it } from 'vitest';
import { onSwipe } from './swipe';

function follow() {
	const element = new EventTarget() as HTMLElement;
	const swipes: string[] = [];
	const end = onSwipe(element, { left: () => swipes.push('left'), right: () => swipes.push('right') });
	const send = (type: string, clientX: number, clientY: number, values: object = {}) => {
		const finger = { pointerId: 1, isPrimary: true, pointerType: 'touch' };
		element.dispatchEvent(Object.assign(new Event(type), finger, { clientX, clientY }, values));
	};
	const turn = (timeStamp: number, deltaX: number, deltaY: number, values: object = {}) => {
		const event = Object.assign(new Event('wheel', { cancelable: true }), { deltaX, deltaY, ctrlKey: false }, values);
		Object.defineProperty(event, 'timeStamp', { value: timeStamp });
		element.dispatchEvent(event);
		return event;
	};
	return { swipes, end, send, turn };
}

describe('onSwipe', () => {
	it('tells a swipe to the left from one to the right', () => {
		const { swipes, send } = follow();
		send('pointerdown', 200, 100);
		send('pointerup', 120, 110);
		send('pointerdown', 120, 100);
		send('pointerup', 200, 90);
		expect(swipes).toEqual(['left', 'right']);
	});

	it('leaves out what is too short or too steep', () => {
		const { swipes, send } = follow();
		send('pointerdown', 100, 100);
		send('pointerup', 120, 100);
		send('pointerdown', 100, 100);
		send('pointerup', 160, 160);
		expect(swipes).toEqual([]);
	});

	it('leaves out what the browser takes over to scroll', () => {
		const { swipes, send } = follow();
		send('pointerdown', 100, 100);
		send('pointercancel', 100, 120);
		send('pointerup', 200, 120);
		expect(swipes).toEqual([]);
	});

	it('leaves out two fingers and the mouse', () => {
		const { swipes, send } = follow();
		send('pointerdown', 100, 100);
		send('pointerdown', 150, 100, { pointerId: 2, isPrimary: false });
		send('pointerup', 200, 100);
		send('pointerup', 250, 100, { pointerId: 2, isPrimary: false });
		send('pointerdown', 100, 100, { pointerType: 'mouse' });
		send('pointerup', 200, 100, { pointerType: 'mouse' });
		expect(swipes).toEqual([]);
	});

	it('takes a run of the wheel as one swipe, however long it goes on', () => {
		const { swipes, turn } = follow();
		for (let time = 0; time < 800; time += 16) turn(time, -20, 1);
		for (let time = 1000; time < 1800; time += 16) turn(time, 20, 1);
		expect(swipes).toEqual(['right', 'left']);
	});

	it('takes a turn to the other side as another swipe, while the first still goes on', () => {
		const { swipes, turn } = follow();
		for (let time = 0; time < 400; time += 16) turn(time, -20, 1);
		for (let time = 400; time < 800; time += 16) turn(time, 20, 1);
		expect(swipes).toEqual(['right', 'left']);
	});

	it('leaves scrolling down and pinches to the browser', () => {
		const { swipes, turn } = follow();
		const scrolled = turn(0, 5, 100);
		const pinched = turn(200, 100, 0, { ctrlKey: true });
		const swiped = turn(400, 100, 5);
		expect([scrolled, pinched, swiped].map((event) => event.defaultPrevented)).toEqual([false, false, true]);
		expect(swipes).toEqual(['left']);
	});

	it('stops when it is ended', () => {
		const { swipes, end, send, turn } = follow();
		end();
		turn(0, 100, 0);
		send('pointerdown', 100, 100);
		send('pointerup', 200, 100);
		expect(swipes).toEqual([]);
	});
});
