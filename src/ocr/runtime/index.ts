/** A build of the recognition runtime: its files, served by Lens itself, and what it computes on. */
export interface Runtime {
	files: { mjs: string; wasm: string };
	provider: 'wasm' | 'webgpu';
}
