import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import type { Runtime } from '.';

export const runtime: Runtime = {
	files: { mjs, wasm },
	provider: 'webgpu'
};
