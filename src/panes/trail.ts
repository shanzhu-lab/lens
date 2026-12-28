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

	/** Goes to the step before, or stays at the first. */
	back(): Trail<Step> {
		return this.#at > 0 ? new Trail(this.#steps, this.#at - 1) : this;
	}

	/** Goes to the step after, or stays at the last. */
	forward(): Trail<Step> {
		return this.#at < this.#steps.length - 1 ? new Trail(this.#steps, this.#at + 1) : this;
	}
}
