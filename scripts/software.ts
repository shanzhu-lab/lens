import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const FILE = 'credits/software.json';
const PACKAGE = /.*node_modules\/((?:@[^/]+\/)?[^/]+)\//;
const root = join(import.meta.dirname, '..');

function creditOf(name: string, texts: Record<string, string>) {
	const folder = join(root, 'node_modules', name);
	const { version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
	const file = texts[name]
		? join(root, texts[name])
		: readdirSync(folder)
				.filter((entry) => /^licen[sc]e/i.test(entry))
				.map((entry) => join(folder, entry))[0];
	if (!license || !file) throw new Error(`${name} ships without a license text`);
	return { name, version, license, text: readFileSync(file, 'utf8') };
}

/**
 * Serves the version and license of every package that ships in the app as `credits/software.json`.
 * The build fails on a package that is bundled and not named, and on one without a license text.
 * `texts` names a file for a package that brings none.
 */
export function software(names: string[], texts: Record<string, string>): Plugin {
	const credits = () => JSON.stringify(names.map((name) => creditOf(name, texts)));
	return {
		name: 'lens-software',
		configureServer(server) {
			server.middlewares.use(`${server.config.base}${FILE}`, (_, response) => {
				response.setHeader('Content-Type', 'application/json');
				response.end(credits());
			});
		},
		generateBundle(_, bundle) {
			for (const chunk of Object.values(bundle)) {
				for (const id of chunk.type === 'chunk' ? chunk.moduleIds : []) {
					const name = PACKAGE.exec(id)?.[1];
					if (name && !names.includes(name)) this.error(`${name} is bundled and has no credit`);
				}
			}
			this.emitFile({ type: 'asset', fileName: FILE, source: credits() });
		}
	};
}
