import type { Point } from './view';

/** What one finger or the mouse draws with, in place of moving things. */
export interface Pen {
	/** Takes the line so far. */
	draw: (line: Point[]) => void;
	/** Finishes the line. */
	lift: () => void;
	/** Gives the line up, as another finger joined or the system took over. */
	drop: () => void;
}

/** What to do with the fingers on an element. Points are in the pixels of the element. */
export interface FingerGestures {
	/** What to draw with. Without it, one finger moves things as two fingers do. */
	pen?: Pen | undefined;
	/** Takes where one or two fingers were, and where they are now. */
	move: (before: Point[], after: Point[]) => void;
	/** Takes a tap that moved nothing, or the press of a key on a button in the element. */
	tap: (event: MouseEvent, at: Point) => void;
}

const STILL = 8;

/** Where a pointer is, in the pixels of an element. */
export function pointIn(element: HTMLElement, { clientX, clientY }: { clientX: number; clientY: number }): Point {
	const { left, top } = element.getBoundingClientRect();
	return { x: clientX - left, y: clientY - top };
}

/**
 * Follows up to two fingers on an element, or the mouse as one.
 * The browser must leave their movements alone there, by the style `touch-action: none`.
 * Returns what ends it.
 */
export function onFingers(element: HTMLElement, { pen, move, tap }: FingerGestures): () => void {
	const listeners = new AbortController();
	const { signal } = listeners;
	const fingers = new Map<number, Point>();
	let travelled = 0;
	let line: Point[] | undefined;

	function endLine(how: 'lift' | 'drop'): void {
		if (line && line.length > 1) pen?.[how]();
		line = undefined;
	}

	function press(event: PointerEvent): void {
		if (event.button !== 0) return;
		if (fingers.size === 0) {
			travelled = 0;
			line = [pointIn(element, event)];
		} else {
			endLine('drop');
		}
		if (fingers.size < 2) fingers.set(event.pointerId, pointIn(element, event));
	}

	function drag(event: PointerEvent): void {
		if (event.buttons === 0) release(event);
		const from = fingers.get(event.pointerId);
		if (!from) return;
		const to = pointIn(element, event);
		travelled += Math.hypot(to.x - from.x, to.y - from.y);
		if (travelled < STILL && fingers.size === 1) return;
		element.setPointerCapture(event.pointerId);
		const before = [...fingers.values()];
		fingers.set(event.pointerId, to);
		if (!pen || before.length > 1) {
			move(before, [...fingers.values()]);
		} else if (line) {
			line = [...line, to];
			pen.draw(line);
		}
	}

	function release(event: PointerEvent): void {
		if (fingers.delete(event.pointerId)) endLine('lift');
	}

	function cancel(event: PointerEvent): void {
		if (fingers.delete(event.pointerId)) endLine('drop');
	}

	element.addEventListener('pointerdown', press, { signal });
	element.addEventListener('pointermove', drag, { signal });
	element.addEventListener('pointerup', release, { signal });
	element.addEventListener('pointercancel', cancel, { signal });
	element.addEventListener(
		'click',
		(event) => {
			if (travelled < STILL) tap(event, pointIn(element, event));
		},
		{ signal }
	);
	return () => listeners.abort();
}
