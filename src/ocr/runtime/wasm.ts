import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import type { Runtime } from '.';

export const runtime: Runtime = { files: { mjs, wasm }, provider: 'wasm' };
