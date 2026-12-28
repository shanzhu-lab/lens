interface GestureEvent extends UIEvent {
	readonly scale: number;
	readonly clientX: number;
	readonly clientY: number;
}

declare global {
	interface HTMLElementEventMap {
		gesturestart: GestureEvent;
		gesturechange: GestureEvent;
	}
	interface DocumentEventMap {
		gesturestart: GestureEvent;
		gesturechange: GestureEvent;
	}
}

/** What to do with the gestures of two fingers on a trackpad. */
export interface TrackpadGestures {
	/** Takes where the pointer is in the window, and how much larger things get since the last call. */
	pinch: (at: { clientX: number; clientY: number }, factor: number) => void;
	/** Takes how far the content is scrolled, in pixels to the right and down. */
	scroll: (across: number, down: number) => void;
}

const WHEEL_PER_FACTOR = 100;

/**
 * Follows the gestures of a trackpad over an element, in place of what the browser does with them.
 * Safari reports a pinch by events of its own, and others as a wheel turned with the Control key.
 * On a touchscreen, Safari reports the pinches of two fingers in the same way, and those are left out.
 * Returns what ends it.
 */
export function onTrackpad(element: HTMLElement, { pinch, scroll }: TrackpadGestures): () => void {
	const listeners = new AbortController();
	const options = { signal: listeners.signal, passive: false };
	let scale = 1;
	let touches = 0;
	const count = (event: TouchEvent) => (touches = event.touches.length);
	for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) {
		element.addEventListener(type, count, { signal: listeners.signal, passive: true });
	}
	element.addEventListener(
		'wheel',
		(event) => {
			event.preventDefault();
			if (event.ctrlKey) pinch(event, Math.exp(-event.deltaY / WHEEL_PER_FACTOR));
			else scroll(event.deltaX, event.deltaY);
		},
		options
	);
	element.addEventListener(
		'gesturestart',
		(event) => {
			event.preventDefault();
			scale = 1;
		},
		options
	);
	element.addEventListener(
		'gesturechange',
		(event) => {
			event.preventDefault();
			if (touches === 0) pinch(event, event.scale / scale);
			scale = event.scale;
		},
		options
	);
	return () => listeners.abort();
}

/** Keeps every pinch from zooming the whole page, which would push panes off the screen. */
export function keepPageSize(): void {
	const options = { passive: false };
	document.addEventListener('gesturestart', (event) => event.preventDefault(), options);
	document.addEventListener('gesturechange', (event) => event.preventDefault(), options);
	document.addEventListener(
		'wheel',
		(event) => {
			if (event.ctrlKey) event.preventDefault();
		},
		options
	);
}
