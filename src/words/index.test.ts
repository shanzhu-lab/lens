import { describe, expect, it } from 'vitest';
import { Words } from '.';

const handedict = `#! schema=1

# aa 5.10
後 后 [hou4] /hinter (P)/
# 4.10
后 后 [hou4] /Kaiserin (S)/
`;
const cedict = `#! schema=1

# aa 5.10
后 后 [Hou4] /surname Hou/
# 5.10
后 后 [hou4] /empress/
# 5.10
後 后 [hou4] /back/
# 4.40
卡拉OK 卡拉OK [ka3 la1 O K] /karaoke/
# 2.10
薄荷茶 薄荷茶 [bo4 he5] /mint tea/
# 5.90
道 道 [dao4] /way/
# 5.90
藏 藏 [zang4] /storehouse/
# 0.00
道藏 道藏 [Dao4 zang4] /Daoist scripture/
`;
const words = new Words(handedict, cedict);

describe('Words', () => {
	it('gathers the entries of both dictionaries that lead with the same characters', () => {
		const said = words.look('后').headwords.map(({ traditional, lookups }) => ({
			traditional,
			lookups: lookups.map(({ dictionary, pinyin }) => `${dictionary} ${pinyin}`)
		}));
		expect(said).toEqual([
			{ traditional: '後', lookups: ['HanDeDict hòu', 'CC-CEDICT hòu'] },
			{ traditional: '后', lookups: ['HanDeDict hòu', 'CC-CEDICT Hòu', 'CC-CEDICT hòu'] }
		]);
	});

	it('gives each Chinese character its pinyin in the first entry', () => {
		expect(words.look('后').characters).toEqual([{ simplified: '后', traditional: '後', pinyin: 'hòu' }]);
		expect(words.look('卡拉OK').characters.map(({ pinyin }) => pinyin)).toEqual(['kǎ', 'lā']);
	});

	it('gives no pinyin if the entry does not have a syllable for each character', () => {
		expect(words.look('薄荷茶').characters.map(({ pinyin }) => pinyin)).toEqual([undefined, undefined, undefined]);
	});

	it('keeps a headword that a sense refers to in one piece', () => {
		const chineseIn = (sense: string) =>
			words.splitSense(sense).flatMap(({ text, start, chinese }) => (chinese ? [[start, text]] : []));
		expect(chineseIn('CL:後|后[hòu]')).toEqual([
			[3, '後'],
			[5, '后']
		]);
		expect(chineseIn('see 道藏[Dào zàng] or 卡拉OK')).toEqual([
			[4, '道藏'],
			[20, '卡拉OK']
		]);
		expect(chineseIn('the way 道藏后 leads')).toEqual([
			[8, '道'],
			[9, '藏'],
			[10, '后']
		]);
		expect(chineseIn('mint tea')).toEqual([]);
	});

	it('has no headword for a word without an entry', () => {
		expect(words.look('前')).toEqual({
			text: '前',
			characters: [{ simplified: '前', traditional: '前' }],
			headwords: []
		});
	});
});
