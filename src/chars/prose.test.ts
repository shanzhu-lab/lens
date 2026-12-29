import { describe, expect, it } from 'vitest';
import { proseOf } from './prose';

const tree = { simplified: '木', traditional: '木' };

describe('proseOf', () => {
	it('sets off readings and characters, and keeps every letter', () => {
		const text = 'Ein Mensch 亻 /rén/ im Schatten eines Baumes 木, der/die/das.';
		const prose = proseOf(text, (glyph) => (glyph === '木' ? tree : undefined));
		expect(prose.map((piece) => piece.text).join('')).toBe(text);
		expect(prose.filter(({ kind }) => kind !== 'text')).toEqual([
			{ kind: 'glyph', text: '亻', target: undefined },
			{ kind: 'pinyin', text: '/rén/' },
			{ kind: 'glyph', text: '木', target: tree }
		]);
	});
});
