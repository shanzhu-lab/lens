/** The steps of a walk, and which of them is current. A trail never changes, and each move gives another one. */
export class Trail<Step> {
	readonly #steps: readonly Step[];
	readonly #at: number;

	/** A trail of some steps, at the last of them unless told otherwise. */
	constructor(steps: readonly Step[] = [], at = steps.length - 1) {
		this.#steps = steps;
		this.#at = at;
	}

	/** The current step, or undefined if there are no steps. */
	get current(): Step | undefined {
		return this.#steps[this.#at];
	}

	/** Takes a new step after the current one, in place of those that followed it. */
	walk(step: Step): Trail<Step> {
		return new Trail([...this.#steps.slice(0, this.#at + 1), step]);
	}

	/** Goes to the nearest step before that counts, or stays if there is none. */
	back(counts: (step: Step) => boolean = () => true): Trail<Step> {
		return this.#goTo(this.#steps.findLastIndex((step, place) => place < this.#at && counts(step)));
	}

	/** Goes to the nearest step after that counts, or stays if there is none. */
	forward(counts: (step: Step) => boolean = () => true): Trail<Step> {
		return this.#goTo(this.#steps.findIndex((step, place) => place > this.#at && counts(step)));
	}

	#goTo(place: number): Trail<Step> {
		return place < 0 ? this : new Trail(this.#steps, place);
	}
}
