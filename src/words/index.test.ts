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

	it('has no headword for a word without an entry', () => {
		expect(words.look('前')).toEqual({
			text: '前',
			characters: [{ simplified: '前', traditional: '前' }],
			headwords: []
		});
	});
});
