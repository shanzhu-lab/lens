const TILT = 8;
const SWAY = {
	duration: 2000,
	delay: -1000,
	easing: 'ease-in-out',
	direction: 'alternate',
	iterations: Infinity
} as const;
const REST = { duration: 500, easing: 'ease-out' };

/** Lets an element sway slowly from side to side. It comes to rest gently, and is tilted if motion is to be reduced. */
export function wiggle(element: HTMLElement): () => void {
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const tilts = still ? [TILT, TILT] : [-TILT, TILT];
	const sway = element.animate({ rotate: tilts.map((tilt) => `${tilt}deg`) }, SWAY);
	return () => {
		const { rotate } = getComputedStyle(element);
		sway.cancel();
		if (!still) element.animate({ rotate: [rotate, '0deg'] }, REST);
	};
}
