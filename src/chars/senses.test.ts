import { describe, expect, it } from 'vitest';
import { sensesOf } from './senses';

const lines = (...readings: [string, string | null][]) =>
	sensesOf(readings.map(([pinyin, gloss]) => ({ pinyin, gloss }))).map(({ pinyin, label, gloss }) => [
		label ?? pinyin.join(' / '),
		gloss
	]);

describe('sensesOf', () => {
	it('keeps readings with different meanings apart', () => {
		expect(lines(['gān', 'trocken'], ['gàn', 'Stamm, Rumpf, machen'])).toEqual([
			['gān', 'trocken'],
			['gàn', 'Stamm, Rumpf, machen']
		]);
	});

	it('gives readings with the same meaning together', () => {
		expect(lines(['gěi', 'geben, für'], ['jǐ', 'geben, für'])).toEqual([['gěi / jǐ', 'geben, für']]);
	});

	it.each([
		['ursprünglich', 'Kopf', 'urspr.', 'Kopf'],
		['ursprünglich wohl', 'Flutwelle', 'urspr.', 'wohl Flutwelle'],
		['wohl ursprünglich', 'Flutwelle', 'urspr.', 'wohl Flutwelle'],
		['ursprünglich evtl.', 'klettern', 'urspr.', 'evtl. klettern'],
		['einst', 'Ohrschmuck', 'einst', 'Ohrschmuck']
	])('sets off what the character first meant: %s', (words, meaning, label, gloss) => {
		expect(lines(['tiān', `Himmel, Tag; ${words}: ${meaning}`])).toEqual([
			['tiān', 'Himmel, Tag'],
			[label, gloss]
		]);
	});

	it('gives the first meaning once, after the last reading that has it', () => {
		expect(
			lines(['jiāng', 'bringen; ursprünglich: nehmen'], ['jiàng', 'General; ursprünglich: nehmen'], ['qiāng', 'bitten'])
		).toEqual([
			['jiāng', 'bringen'],
			['jiàng', 'General'],
			['urspr.', 'nehmen'],
			['qiāng', 'bitten']
		]);
	});

	it('keeps a reading without a meaning', () => {
		expect(lines(['bó', null])).toEqual([['bó', undefined]]);
	});
});
