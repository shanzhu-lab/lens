import { load } from '../load';

declare const __LENS_BUILT__: string | null;

/** Whose work a dataset or a model is, where it comes from, and under which license, as an SPDX expression. */
export interface Credit {
	title: string;
	author: string;
	source: string;
	license: string;
	/** What was changed, in short. */
	change: string;
	/** The public repository of Shanzhu that builds it, if there is one. */
	repository?: string;
	/** The name of the build's notice, if it has one. */
	notice?: string;
}

/** A package that ships in the app, with the text of its license. */
export interface Software {
	name: string;
	version: string;
	license: string;
	text: string;
}

/** Where the public projects of Shanzhu are. */
export const organization = 'https://github.com/shanzhu-lab';

/** Where the source code of Lens is. */
export const sourceCode = `${organization}/lens`;

/** Who is responsible for Lens, as German law asks a site to say. */
export const impressum = 'https://shanzhu.de/impressum.html';

/** When this version of Lens was built, which its deployment follows at once, or null on the development server. */
export const deployed = __LENS_BUILT__ === null ? null : new Date(__LENS_BUILT__);

/** The datasets, Guder's first, and the rules of the sentences with the dictionary they hold. */
export const data: Credit[] = [
	{
		title: '2000+ Schriftzeichen-Etymographien',
		author: 'Andreas Guder 顾安达',
		source: 'https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/',
		license: 'CC-BY-SA-4.0',
		change: 'split into one entry per character, with parts and strokes added',
		repository: `${organization}/chars-guder`,
		notice: 'chars-guder'
	},
	{
		title: 'HanDeDict',
		author: 'Gábor L Ugray and contributors, with word frequencies from wordfreq by Robyn Speer',
		source: 'https://github.com/gugray/HanDeDict',
		license: 'CC-BY-SA-4.0',
		change: 'edit history removed, sorted by frequency',
		repository: `${organization}/dict-handedict`,
		notice: 'dict-handedict'
	},
	{
		title: 'CC-CEDICT',
		author: 'MDBG and contributors, with word frequencies from wordfreq by Robyn Speer',
		source: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict',
		license: 'CC-BY-SA-4.0',
		change: 'sorted by frequency',
		repository: `${organization}/dict-cedict`,
		notice: 'dict-cedict'
	},
	{
		title: 'Make Me a Hanzi',
		author: 'Shaunak Kishore, based on fonts by Arphic Technology',
		source: 'https://github.com/skishore/makemeahanzi',
		license: 'Arphic-1999',
		change: 'coordinates rounded, medians removed, and only the characters Guder explains kept',
		repository: `${organization}/chars-makemeahanzi`,
		notice: 'chars-makemeahanzi'
	},
	{
		title: 'sentence-roles',
		author: 'Adrian Hill, with the dictionary from jieba by Sun Junyi',
		source: `${organization}/sentence-roles`,
		license: 'MIT OR Apache-2.0',
		change: 'compiled to WebAssembly together with the crates listed in its notice',
		notice: 'sentence-roles'
	}
];

/** The models that recognize the text. */
export const models: Credit[] = [
	{
		title: 'PP-OCRv6',
		author: 'the PaddlePaddle authors, converted to ONNX by snowfluke',
		source: 'https://huggingface.co/snowfluke/ppu-paddle-ocr-models',
		license: 'Apache-2.0',
		change: 'used as converted'
	}
];

/** The licenses of the datasets and models, by their SPDX identifiers. */
export const licenses = [...new Set([...data, ...models].flatMap(({ license }) => license.split(' OR ')))];

/** The packages that ship in the app. */
export async function loadSoftware(): Promise<Software[]> {
	return (await load('credits/software.json')).json();
}

/** The full notice of a dataset, with every change its build made. */
export async function loadNotice(name: string): Promise<string> {
	return (await load(`credits/notices/${name}.md`)).text();
}

/** The text of a license, by its SPDX identifier. */
export async function loadLicense(id: string): Promise<string> {
	return (await load(`credits/licenses/${id}.txt`)).text();
}
