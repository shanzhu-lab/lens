import { describe, expect, it } from 'vitest';
import { Cedict } from './cedict';
import { syllablesOf, withToneMarks } from './pinyin';

const file = `#! schema=1
# A header

# aa 5.10
後 后 [hou4] /hinter (P)/nach (P), danach (Adv)/
# bb 4.38
休息 休息 [xiu1 xi5] /sich ausruhen (V); Bsp.: 休息室 休息室 -- Lounge; Foyer; Bsp.: 休息一會兒 休息一会儿 -- eine Pause machen;/
# 4.10
后 后 [hou4] /empress/variant of 後|后[hou4]/
# cc 0
宮保雞丁 宫保鸡丁 [gong1 bao3 ji1 ding1] /Kung Pao Huhn (S, Ess)/
`;
const dictionary = new Cedict(file);

describe('Cedict', () => {
	it('finds an entry under both its headwords, the most frequent first', () => {
		expect(dictionary.find('后').map(({ traditional }) => traditional)).toEqual(['後', '后']);
		expect(dictionary.find('後').map(({ simplified }) => simplified)).toEqual(['后']);
		expect(dictionary.find('前')).toEqual([]);
	});

	it('knows the frequency of a headword, 0 for one without', () => {
		expect(dictionary.frequencyOf('后')).toBe(5.1);
		expect(dictionary.frequencyOf('宮保雞丁')).toBe(0);
		expect(dictionary.frequencyOf('前')).toBeUndefined();
		expect(dictionary.longest).toBe(4);
	});

	it('takes the examples out of a sense', () => {
		expect(dictionary.find('休息')[0]?.senses).toEqual([
			{
				text: 'sich ausruhen (V)',
				examples: [
					{ chinese: '休息室', translation: 'Lounge; Foyer' },
					{ chinese: '休息一会儿', translation: 'eine Pause machen' }
				]
			}
		]);
	});

	it('writes the pinyin of an entry and of a sense with tone marks', () => {
		expect(dictionary.find('后')[1]).toMatchObject({
			pinyin: 'hòu',
			senses: [{ text: 'empress' }, { text: 'variant of 後|后[hòu]' }]
		});
	});

	it('rejects a file of another schema and a broken one', () => {
		expect(() => new Cedict(file.replace('schema=1', 'schema=2'))).toThrow('schema');
		expect(() => new Cedict(`${file}後 后 [hou4] /no frequency/\n`)).toThrow('no entry');
	});
});

describe('withToneMarks', () => {
	it('sets the mark on the right vowel', () => {
		expect(withToneMarks('xiu1 lou2 hui4 lu:3 er2 xue2 ma5')).toBe('xiū lóu huì lǚ ér xué ma');
	});

	it('leaves what is no syllable', () => {
		expect(withToneMarks('K xian4 r5 xx5 ·')).toBe('K xiàn r xx ·');
	});
});

describe('syllablesOf', () => {
	it('takes the syllables and leaves letters, digits and punctuation', () => {
		expect(syllablesOf('ka3 la1 O K')).toEqual(['kǎ', 'lā']);
		expect(syllablesOf('Lu:3 · 1 1 wan2 r5')).toEqual(['Lǚ', 'wán', 'r']);
	});
});
