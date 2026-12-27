/**
 * Calls `onend` once after the given seconds, unless it is renewed or stopped before.
 * It counts ticks and not the clock, so the time a phone suspends the page is not held against anything.
 */
export class Patience {
	readonly #seconds: number;
	readonly #timer: ReturnType<typeof setInterval>;
	#passed = 0;

	constructor(seconds: number, onend: () => void) {
		this.#seconds = seconds;
		this.#timer = setInterval(() => {
			this.#passed += 1;
			if (this.#passed < this.#seconds) return;
			this.stop();
			onend();
		}, 1000);
	}

	/** Starts counting anew. */
	renew(): void {
		this.#passed = 0;
	}

	/** Ends the counting without a call. */
	stop(): void {
		clearInterval(this.#timer);
	}
}
