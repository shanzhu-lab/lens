import { runtime } from '#runtime';
import { load, loadUrl } from '../load';
import { Patience } from '../patience';
import { inReadingOrder, type Piece } from './pieces';
import type { Setup } from './setup';
import type { Request, Response } from './worker';

export { isVertical, locate, type Box, type Piece } from './pieces';
export type { Setup } from './setup';

const CHOSEN: Setup = { model: 'small', threads: 1 };
const STARTED_WITHIN = 60;

async function bytesOf(response: Promise<Body>): Promise<ArrayBuffer> {
	return (await response).arrayBuffer();
}

/** Reads the text in pictures, on this device and one picture after the other. */
export class Recognizer {
	/** Settles once the models are loaded and started, and rejects if they cannot be or if that stalls. */
	readonly ready: Promise<void>;
	readonly #worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
	#last: Promise<unknown>;

	constructor(setup: Setup = CHOSEN) {
		this.ready = this.#open(setup);
		this.#last = this.ready;
	}

	/** The pieces of text in the picture, in reading order. */
	read(picture: ImageBitmap): Promise<Piece[]> {
		const reading = this.#last
			.catch(() => undefined)
			.then(() => this.ready)
			.then(() => this.#ask({ picture }))
			.then((pieces) => inReadingOrder(pieces.filter(({ text }) => text.trim() !== '')));
		this.#last = reading;
		return reading;
	}

	/** Frees the models. Nothing can be read afterwards. */
	close(): void {
		this.#worker.terminate();
	}

	async #open({ model, threads }: Setup): Promise<void> {
		const [binary, detection, recognition, characters] = await Promise.all([
			bytesOf(loadUrl(runtime.files.wasm)),
			bytesOf(load(`models/${model}/detection.onnx`)),
			bytesOf(load(`models/${model}/recognition.onnx`)),
			bytesOf(load(`models/${model}/characters.txt`))
		]);
		const files = { binary, detection, recognition, characters };
		await new Promise<unknown>((resolve, reject) => {
			const patience = new Patience(STARTED_WITHIN, () =>
				reject(new Error('Recognition did not start. Reload the page.'))
			);
			this.#ask({ threads, files }, Object.values(files))
				.finally(() => patience.stop())
				.then(resolve, reject);
		});
	}

	#ask(request: Request, transferred: Transferable[] = []): Promise<Piece[]> {
		return new Promise((resolve, reject) => {
			this.#worker.onmessage = ({ data }: MessageEvent<Response>) => {
				if ('error' in data) reject(new Error(data.error));
				else resolve(data.pieces);
			};
			this.#worker.onerror = (event) => reject(new Error(event.message || 'The worker did not load'));
			this.#worker.postMessage(request, transferred);
		});
	}
}
