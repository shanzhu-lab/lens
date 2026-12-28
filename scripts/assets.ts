/**
 * Collects in `static/` what Lens serves beside its code:
 * the models, datasets and rules its flake pins, and the build of `chars-guder` in `vendor/`, each with its notice and licenses.
 */
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { compile, type JSONSchema } from 'json-schema-to-typescript';

const SCHEMA = 1;
const root = join(import.meta.dirname, '..');
const out = join(root, 'static');

interface Guder {
	meta: { schema: number };
	characters: { char: string; traditional?: string | null; strokesIn?: Record<string, unknown> | null }[];
}

interface MakeMeAHanzi {
	meta: { schema: number; notice: string };
	characters: Record<string, { outline: string }[]>;
}

async function build(installable: string): Promise<string> {
	const { stdout } = await promisify(execFile)(
		'nix',
		['build', installable, '--no-link', '--no-update-lock-file', '--print-out-paths'],
		{ cwd: root }
	);
	return stdout.trim();
}

async function dayOfCommit(): Promise<string> {
	const { stdout } = await promisify(execFile)('git', ['log', '-1', '--format=%cs'], { cwd: root });
	return stdout.trim();
}

async function readJson<T extends { meta: { schema: number } }>(path: string): Promise<T> {
	const data = JSON.parse(await readFile(path, 'utf8')) as T;
	if (data.meta.schema !== SCHEMA) throw new Error(`${path} has the schema ${data.meta.schema} and not ${SCHEMA}`);
	return data;
}

/** The outlines of the glyphs Guder explains and of their other forms, without the medians. */
function cutOutlines({ meta, characters }: MakeMeAHanzi, guder: Guder, day: string) {
	const glyphs = guder.characters.flatMap(({ char, traditional, strokesIn }) => [
		char,
		...(traditional ? [traditional] : []),
		...Object.keys(strokesIn ?? {})
	]);
	const kept = [...new Set(glyphs)].flatMap((glyph) => {
		const strokes = characters[glyph];
		return strokes ? [[glyph, strokes.map(({ outline }) => outline)] as const] : [];
	});
	const change = `Changed again by shanzhu-lens on ${day}: only the ${kept.length} glyphs of the characters in chars-guder are kept, and the medians are left out.`;
	return { meta: { ...meta, notice: `${meta.notice} ${change}` }, characters: Object.fromEntries(kept) };
}

const guder = join(root, 'vendor/chars-guder');
const [models, handedict, cedict, makemeahanzi, sentenceRoles] = await Promise.all([
	build('.#models'),
	build('.#dict-handedict'),
	build('.#dict-cedict'),
	build('.#chars-makemeahanzi'),
	build('.#sentence-roles')
]);
const builds = {
	'dict-handedict': handedict,
	'dict-cedict': cedict,
	'chars-guder': guder,
	'chars-makemeahanzi': makemeahanzi,
	'sentence-roles': sentenceRoles
};

for (const folder of ['models', 'data', 'credits']) await rm(join(out, folder), { recursive: true, force: true });
for (const folder of ['models/small', 'models/tiny', 'data', 'credits/notices', 'credits/licenses']) {
	await mkdir(join(out, folder), { recursive: true });
}

for (const size of ['small', 'tiny']) {
	for (const file of await readdir(join(models, size))) {
		await writeFile(join(out, 'models', size, file), await readFile(join(models, size, file)));
	}
}
await writeFile(join(out, 'data/handedict.u8'), await readFile(join(handedict, 'dict-handedict.u8')));
await writeFile(join(out, 'data/cedict.u8'), await readFile(join(cedict, 'dict-cedict.u8')));
await writeFile(join(out, 'data/sentence-roles.wasm'), await readFile(join(sentenceRoles, 'sentence-roles.wasm')));

const characters = await readJson<Guder>(join(guder, 'characters.json'));
await writeFile(join(out, 'data/characters.json'), JSON.stringify(characters));
const strokes = await readJson<MakeMeAHanzi>(join(makemeahanzi, 'strokes.json'));
const outlines = cutOutlines(strokes, characters, await dayOfCommit());
await writeFile(join(out, 'data/outlines.json'), JSON.stringify(outlines));

for (const [name, result] of Object.entries(builds)) {
	await writeFile(join(out, 'credits/notices', `${name}.md`), await readFile(join(result, 'NOTICE.md')));
}
for (const result of [models, ...Object.values(builds)]) {
	for (const license of await readdir(join(result, 'LICENSES'))) {
		await writeFile(join(out, 'credits/licenses', license), await readFile(join(result, 'LICENSES', license)));
	}
}

const schema = JSON.parse(await readFile(join(guder, 'schema/characters.schema.json'), 'utf8')) as JSONSchema;
await writeFile(join(root, 'src/chars/guder.ts'), await compile(schema, 'Characters', { format: false }));
