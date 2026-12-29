import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Chars, type Part } from './chars';
import type { Characters } from './chars/guder';
import { Grammar } from './grammar';
import { bandsOf, stretchesOf, type Stretch } from './panes/bands';
import { Words } from './words';

const open = (name: string) => readFileSync(new URL(`../static/data/${name}`, import.meta.url));
const read = (name: string) => open(name).toString('utf8');

describe.skipIf(!existsSync(new URL('../static/data', import.meta.url)))('the datasets', () => {
	let words: Words;
	let guder: Characters;
	let chars: Chars;
	let grammar: Grammar;

	beforeAll(async () => {
		words = new Words(read('handedict.u8'), read('cedict.u8'));
		guder = JSON.parse(read('characters.json')) as Characters;
		chars = new Chars(guder, JSON.parse(read('outlines.json')));
		grammar = await Grammar.start(open('sentence-roles.wasm'));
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

	const sentenceOf = (text: string) => {
		const segments = words.split(text);
		const bands = bandsOf(segments, (all) =>
			grammar.analyze(all.map(({ text }) => words.look(text).headwords[0]?.simplified ?? text))
		);
		return { segments, bands };
	};

	const partsOf = (text: string) => {
		const { segments, bands } = sentenceOf(text);
		const chinese = segments.filter((segment) => segment.chinese).map((segment) => segment.text);
		return bands.map(({ role, start, end, row }) => `${'_'.repeat(row)}${chinese.slice(start, end).join('')} ${role}`);
	};

	it('mark the parts of a sentence', () => {
		expect(partsOf('山竹很好吃')).toEqual(['山竹 subject', '很 adverbial', '好吃 predicate']);
		expect(partsOf('我买了一本书。')).toEqual(['我 subject', '买 predicate', '一本 attributive', '书 object']);
		expect(partsOf('老师让我们写汉字')).toEqual([
			'老师 subject',
			'让 predicate',
			'我们 pivot',
			'写 predicate',
			'汉字 object'
		]);
	});

	it('mark the parts of a sentence in traditional characters', () => {
		expect(partsOf('我買了一本書。')).toEqual(['我 subject', '買 predicate', '一本 attributive', '書 object']);
	});

	it('mark a verb that is an object with its own words', () => {
		expect(partsOf('我喜欢看电影')).toEqual([
			'我 subject',
			'喜欢 predicate',
			'看 predicate',
			'电影 object',
			'_看电影 object'
		]);
	});

	it('keep the clauses of a sentence apart', () => {
		expect(partsOf('  妈妈是老师，爸爸是医生。  ')).toEqual([
			'妈妈 subject',
			'是 predicate',
			'老师 object',
			'爸爸 subject',
			'是 predicate',
			'医生 object'
		]);
	});

	it('leave signs without parts', () => {
		expect(partsOf('禁止停车')).toEqual([]);
		expect(partsOf('請勿觸摸展品')).toEqual([]);
	});

	it('lay out every example over its bands and lead from each of its words to a character', () => {
		const textOf = (stretches: Stretch[]): string => stretches.map(({ text, over }) => text ?? textOf(over)).join('');
		const led = [...read('handedict.u8').matchAll(/^\S+ (\S+) \[.*Bsp\.:/gm)].map(([, headword]) => headword!);
		const examples = [...new Set(led)].flatMap((headword) =>
			words
				.look(headword)
				.headwords.flatMap(({ lookups }) => lookups)
				.flatMap(({ senses }) => senses)
				.flatMap(({ examples }) => examples)
		);
		expect(examples.length).toBeGreaterThan(3000);
		for (const { chinese } of examples) {
			const sentence = sentenceOf(chinese);
			expect(textOf(stretchesOf(sentence))).toBe(chinese);
			for (const word of split(chinese)) expect(words.look(word).characters.length).toBeGreaterThan(0);
		}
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

	it('explain characters without the frequency numbers', () => {
		for (const { char } of guder.characters) {
			const explanation = chars.explain({ simplified: char, traditional: char })!;
			const glosses = explanation.readings.map(({ gloss }) => gloss ?? '');
			expect([...glosses, ...explanation.prose.map(({ text }) => text)].join('')).not.toMatch(/Nr[.,]\s?\d/);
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
