/** What to do when fingers swipe to the left or right. */
export interface Swipes {
	left: () => void;
	right: () => void;
}

const LEAST_LENGTH = 40;
const LEAST_SLOPE = 1.5;
const PAUSE = 80;

/**
 * Follows the swipes over an element, of one finger on a touchscreen or two on a trackpad.
 * A mouse that is dragged does not swipe, as it selects text.
 * The browser must leave movements to the side alone there, by the style `touch-action: pan-y`.
 * Returns what ends it.
 */
export function onSwipe(element: HTMLElement, swipes: Swipes): () => void {
	const listeners = new AbortController();
	followTouch(element, swipes, listeners.signal);
	followWheel(element, swipes, listeners.signal);
	return () => listeners.abort();
}

/** Tells of a movement if it is a swipe, by how far it went to the right and down. Returns whether it is one. */
function tell({ left, right }: Swipes, across: number, down: number): boolean {
	if (Math.abs(across) < Math.max(LEAST_LENGTH, LEAST_SLOPE * Math.abs(down))) return false;
	if (across < 0) left();
	else right();
	return true;
}

function followTouch(element: HTMLElement, swipes: Swipes, signal: AbortSignal): void {
	let start: PointerEvent | undefined;
	element.addEventListener(
		'pointerdown',
		(event) => {
			start = event.isPrimary && event.pointerType !== 'mouse' ? event : undefined;
		},
		{ signal }
	);
	element.addEventListener('pointercancel', () => (start = undefined), { signal });
	element.addEventListener(
		'pointerup',
		(event) => {
			if (event.pointerId !== start?.pointerId) return;
			const { clientX, clientY } = start;
			start = undefined;
			tell(swipes, event.clientX - clientX, event.clientY - clientY);
		},
		{ signal }
	);
}

/**
 * Follows a trackpad, whose swipe is a run of wheel events that goes on by itself after the fingers are lifted.
 * The run ends with a pause, or with a turn to the other side.
 */
function followWheel(element: HTMLElement, swipes: Swipes, signal: AbortSignal): void {
	let last = -Infinity;
	let across = 0;
	let down = 0;
	let told = false;
	element.addEventListener(
		'wheel',
		(event) => {
			if (event.ctrlKey) return;
			const paused = event.timeStamp - last > PAUSE;
			const turned = told && event.deltaX * across > 0;
			if (paused || turned) {
				across = 0;
				down = 0;
				told = false;
			}
			last = event.timeStamp;
			across -= event.deltaX;
			down -= event.deltaY;
			if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) event.preventDefault();
			told ||= tell(swipes, across, down);
		},
		{ signal, passive: false }
	);
}
