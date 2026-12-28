import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Chars, type Part } from './chars';
import type { Characters } from './chars/guder';
import { Words } from './words';

const read = (name: string) => readFileSync(new URL(`../static/data/${name}`, import.meta.url), 'utf8');

describe.skipIf(!existsSync(new URL('../static/data', import.meta.url)))('the datasets', () => {
	let words: Words;
	let guder: Characters;
	let chars: Chars;

	beforeAll(() => {
		words = new Words(read('handedict.u8'), read('cedict.u8'));
		guder = JSON.parse(read('characters.json')) as Characters;
		chars = new Chars(guder, JSON.parse(read('outlines.json')));
	});

	const split = (text: string) =>
		words
			.split(text)
			.filter(({ chinese }) => chinese)
			.map((segment) => segment.text);

	it('split the text of menus and signs', () => {
		expect(split('宫保鸡丁 38元')).toEqual(['宫保鸡丁', '元']);
		expect(split('麻婆豆腐')).toEqual(['麻婆豆腐']);
		expect(split('请勿吸烟')).toEqual(['请勿吸烟']);
		expect(split('营业时间：上午九点至下午六点')).toEqual(['营业时间', '上午', '九点', '至', '下午', '六点']);
		expect(split('請勿觸摸展品')).toEqual(['請勿', '觸摸', '展品']);
		expect(split('緊急出口')).toEqual(['緊急出口']);
	});

	it('give both forms of the characters of a word', () => {
		expect(words.look('營業時間').characters[0]).toEqual({
			simplified: '营',
			traditional: '營',
			pinyin: 'yíng'
		});
		expect(words.look('後').characters).toEqual([{ simplified: '后', traditional: '後', pinyin: 'hòu' }]);
		expect(words.look('卡拉OK').characters.map(({ simplified }) => simplified)).toEqual(['卡', '拉']);
	});

	it('explain a word in German first and then in English', () => {
		const [headword] = words.look('休息').headwords;
		expect(headword?.lookups.map(({ dictionary }) => dictionary)).toEqual(['HanDeDict', 'CC-CEDICT']);
	});

	it('explain every character of Guder in both its forms', () => {
		for (const { char, traditional } of guder.characters) {
			const explanation = chars.explain({ simplified: char, traditional: traditional ?? char });
			expect(explanation?.prose.length).toBeGreaterThan(0);
			expect(explanation?.drawings).toHaveLength(traditional ? 2 : 1);
		}
	});

	it('lead from a character to its parts', () => {
		const parts = chars.explain({ simplified: '休', traditional: '休' })?.parts;
		expect(parts?.map(({ glyph, target }: Part) => [glyph, target?.simplified])).toEqual([
			['亻', '人'],
			['木', '木']
		]);
	});

	it('draw the traditional form in the focus', () => {
		const drawings = chars.explain({ simplified: '发', traditional: '髮' })?.drawings;
		expect(drawings?.map(({ glyph }) => glyph)).toEqual(['发', '髮']);
		expect(drawings?.[1]?.strokes?.some(({ role }) => role === 'sound')).toBe(true);
	});
});
