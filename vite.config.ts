import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import basicSsl from '@vitejs/plugin-basic-ssl';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { offline } from './scripts/offline.ts';
import { size } from './scripts/size.ts';
import { software } from './scripts/software.ts';

const headers = {
	'Cross-Origin-Opener-Policy': 'same-origin',
	'Cross-Origin-Embedder-Policy': 'require-corp'
};
const credits = () =>
	software(['svelte', 'esm-env', 'onnxruntime-web', 'onnxruntime-common', 'ppu-paddle-ocr', 'ppu-ocv'].sort(), {
		'onnxruntime-web': 'notices/onnxruntime-web.txt',
		'onnxruntime-common': 'notices/onnxruntime-common.txt'
	});
const assets = (): Plugin => ({
	name: 'lens-assets',
	apply: 'build',
	buildStart() {
		if (!existsSync(join(import.meta.dirname, 'static/models'))) {
			throw new Error('The models and data are missing. Collect them with: npm run assets');
		}
	}
});

export default defineConfig(({ command, mode }) => {
	const runtime = mode === 'webgpu' ? 'webgpu' : 'wasm';
	const binary = `ort-wasm-simd-threaded${mode === 'webgpu' ? '.asyncify' : ''}.wasm`;
	return {
		base: '/lens/',
		publicDir: 'static',
		define: { __LENS_BUILT__: JSON.stringify(command === 'build' ? new Date() : null) },
		plugins: [
			assets(),
			svelte(),
			credits(),
			offline(['models/tiny/']),
			mode === 'test'
				? size([], [])
				: size(['static/data', 'static/models/small'], [`node_modules/onnxruntime-web/dist/${binary}`]),
			...(command === 'serve' && mode !== 'test' ? [basicSsl()] : [])
		],
		resolve: {
			alias: [
				{ find: /^onnxruntime-web$/, replacement: `onnxruntime-web/${runtime}` },
				{ find: '#runtime', replacement: join(import.meta.dirname, `src/ocr/runtime/${runtime}.ts`) }
			]
		},
		worker: { format: 'es' as const, plugins: () => [credits()] },
		build: {
			rolldownOptions: {
				input: { index: 'index.html', sw: 'src/offline/worker.ts' },
				output: {
					entryFileNames: ({ name }: { name: string }) => (name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js')
				}
			}
		},
		server: { headers },
		preview: { headers },
		test: { include: ['src/**/*.test.ts'] }
	};
});
