import * as ort from 'onnxruntime-web';
import { PaddleOcrService } from 'ppu-paddle-ocr/web';
import { runtime } from '#runtime';
import { DETECTION, withoutDoubt } from './detection';
import type { Piece } from './pieces';

/** The runtime's WebAssembly, the two models and the characters they know. */
export interface Files {
	binary: ArrayBuffer;
	detection: ArrayBuffer;
	recognition: ArrayBuffer;
	characters: ArrayBuffer;
}

/** What the page sends: the files once, then one picture at a time. */
export type Request = { threads: number; files: Files } | { picture: ImageBitmap };

/** What the worker answers to each request. */
export type Response = { pieces: Piece[] } | { error: string };

/** The library with its sessions opened in turn, as WebGPU demands, and only on the chosen provider. */
class Service extends PaddleOcrService {
	#opened: Promise<unknown> = Promise.resolve();

	protected override openSession(_: unknown, model: Uint8Array, role: string): Promise<ort.InferenceSession> {
		const session = this.#opened.then(async () => {
			const created = await ort.InferenceSession.create(model, {
				executionProviders: [runtime.provider],
				graphOptimizationLevel: 'all'
			});
			return role === 'detection' ? withoutDoubt(created) : created;
		});
		this.#opened = session;
		return session;
	}
}

let service: Service | undefined;

async function open(threads: number, { binary, detection, recognition, characters }: Files): Promise<Service> {
	ort.env.wasm.wasmPaths = runtime.files;
	ort.env.wasm.wasmBinary = binary;
	ort.env.wasm.numThreads = threads;
	const opened = new Service({
		model: { detection, recognition, charactersDictionary: characters },
		detection: DETECTION,
		session: { executionProviders: [runtime.provider] }
	});
	await opened.initialize();
	delete ort.env.wasm.wasmBinary;
	return opened;
}

/** Runs `read` and throws what the library only prints, as it returns an empty result after an error. */
async function strictly<Result>(read: () => Promise<Result>): Promise<Result> {
	const print = console.error;
	const printed: string[] = [];
	console.error = (...parts: unknown[]) => printed.push(parts.map(String).join(' '));
	try {
		const result = await read();
		if (printed.length > 0) throw new Error(printed.join('\n'));
		return result;
	} finally {
		console.error = print;
	}
}

async function recognize(picture: ImageBitmap): Promise<Piece[]> {
	const reader = service;
	if (!reader) throw new Error('A picture arrived before the setup');
	const canvas = new OffscreenCanvas(picture.width, picture.height);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) throw new Error('The browser gave no canvas for the picture');
	context.drawImage(picture, 0, 0);
	picture.close();
	const { results } = await strictly(() =>
		reader.recognize(canvas, {
			flatten: true,
			strategy: 'per-box',
			minimumConfidence: 0,
			noCache: true
		})
	);
	return results.map(({ text, box, confidence }) => ({ text, box, confidence }));
}

async function answer(request: Request): Promise<Piece[]> {
	if ('picture' in request) return recognize(request.picture);
	service = await open(request.threads, request.files);
	return [];
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
	let response: Response;
	try {
		response = { pieces: await answer(data) };
	} catch (error) {
		response = { error: error instanceof Error ? error.message : String(error) };
	}
	self.postMessage(response);
};
