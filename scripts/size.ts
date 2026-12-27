import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

const MODULE = 'virtual:lens-size';
const RESOLVED = `\0${MODULE}`;
const root = join(import.meta.dirname, '..');

function filesIn(folder: string): string[] {
	return readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name));
}

/**
 * Serves the size in bytes of what is loaded at the start as `virtual:lens-size`:
 * every file in the folders and the single files, unpacked and as the host compresses them.
 */
export function size(folders: string[], files: string[]): Plugin {
	return {
		name: 'lens-size',
		resolveId: (id) => (id === MODULE ? RESOLVED : undefined),
		load(id) {
			if (id !== RESOLVED) return undefined;
			const contents = [...folders.flatMap(filesIn), ...files.map((file) => join(root, file))].map((path) =>
				readFileSync(path)
			);
			const unpacked = contents.reduce((sum, content) => sum + content.length, 0);
			const download = contents.reduce((sum, content) => sum + gzipSync(content).length, 0);
			return `export const unpacked = ${unpacked};\nexport const download = ${download};`;
		}
	};
}
