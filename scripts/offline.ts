import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

const WORKER = 'sw.js';
const LIST = '__LENS_FILES__';

/** Writes the path and hash of every built file into the service worker, except those under the paths left out. */
export function offline(leftOut: string[]): Plugin {
	return {
		name: 'lens-offline',
		apply: 'build',
		writeBundle({ dir }) {
			if (!dir) throw new Error('The build has no folder');
			const files = readdirSync(dir, { recursive: true, withFileTypes: true })
				.filter((entry) => entry.isFile())
				.map((entry) => relative(dir, join(entry.parentPath, entry.name)))
				.filter((path) => path !== WORKER && !leftOut.some((start) => path.startsWith(start)))
				.sort()
				.map((path) => {
					const hash = createHash('sha256')
						.update(readFileSync(join(dir, path)))
						.digest('hex')
						.slice(0, 16);
					return [path, hash];
				});
			const worker = readFileSync(join(dir, WORKER), 'utf8');
			if (!worker.includes(LIST)) throw new Error('The service worker does not ask for the files');
			writeFileSync(
				join(dir, WORKER),
				worker.replace(LIST, () => JSON.stringify(Object.fromEntries(files)))
			);
		}
	};
}
