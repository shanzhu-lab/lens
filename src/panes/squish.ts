/** How a lump of dough gives way: along x, along y and between them, and how far it moves to the right and down. */
type Squish = [xx: number, yy: number, xy: number, x: number, y: number];

const MAX_SQUISH = 0.63;
const MAX_BULGE = 0.08;
const MAX_PUSH = 0.07;
const SPRING = { stiffness: 260, damping: 13, kick: 9 };
const ROUND: Squish = [0, 0, 0, 0, 0];
const EYE = { y: -0.45, z: 0.89 };

/** The squish of a press on a spot of a ball, each from -1 to 1 to the right and down, seen from a little above. */
export function squishFrom(right: number, down: number): Squish {
	const far = Math.max(Math.hypot(right, down), 1);
	const x = right / far;
	const y = down / far + EYE.y;
	const z = Math.sqrt(Math.max(1 - (right / far) ** 2 - (down / far) ** 2, 0)) + EYE.z;
	const length = Math.hypot(x, y, z);
	return [(x / length) ** 2, (y / length) ** 2, (x * y) / length ** 2, x / length, y / length];
}

/** The squish as a CSS transform: flatter along the press, wider around it, and pushed away from it. */
export function transformOf([xx, yy, xy, x, y]: Squish, pressed: number): string {
	const wide = 1 + MAX_BULGE * pressed;
	const flat = -(MAX_SQUISH + MAX_BULGE);
	const matrix = [wide + flat * xx, flat * xy, flat * xy, wide + flat * yy].map((value) => value.toFixed(4));
	return `translate(${(-100 * MAX_PUSH * x).toFixed(2)}%, ${(-100 * MAX_PUSH * y).toFixed(2)}%) matrix(${matrix.join(', ')}, 0, 0)`;
}

/** Lets a button of dough be squished from where it is pressed. It recovers like a spring. */
export function squish(button: HTMLElement): () => void {
	const listening = new AbortController();
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const now = [...ROUND, 0];
	let goal = [...ROUND, 0];
	let speed = now.map(() => 0);
	let previous: number | undefined;
	let frame = 0;

	function step(time: number): void {
		const elapsed = Math.min(Math.max(time - (previous ?? time), 0), 32) / 1000;
		previous = time;
		for (const [i, value] of now.entries()) {
			speed[i]! += ((goal[i]! - value) * SPRING.stiffness - speed[i]! * SPRING.damping) * elapsed;
			now[i] = value + speed[i]! * elapsed;
		}
		button.style.transform = transformOf(now as unknown as Squish, now[5]!);
		const left = Math.hypot(...now.map((value, i) => goal[i]! - value), ...speed.map((value) => value / 10));
		if (left > 0.0005) {
			frame = requestAnimationFrame(step);
			return;
		}
		previous = undefined;
		if (goal[5] === 0) button.style.transform = '';
	}

	function start(): void {
		if (previous !== undefined) return;
		previous = performance.now();
		frame = requestAnimationFrame(step);
	}

	function press({ clientX, clientY }: PointerEvent): void {
		if (still.matches || button.matches(':disabled')) return;
		const { left, top, width, height } = button.getBoundingClientRect();
		goal = [...squishFrom(((clientX - left) / width) * 2 - 1, ((clientY - top) / height) * 2 - 1), 1];
		speed = goal.map((value) => value * SPRING.kick);
		start();
	}

	function release(): void {
		if (goal[5] === 0) return;
		goal = [...ROUND, 0];
		start();
	}

	button.addEventListener('pointerdown', press, { signal: listening.signal });
	for (const type of ['pointerup', 'pointercancel']) {
		addEventListener(type, release, { signal: listening.signal });
	}
	return () => {
		listening.abort();
		cancelAnimationFrame(frame);
	};
}
