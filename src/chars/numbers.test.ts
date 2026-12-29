import { describe, expect, it } from 'vitest';
import { withoutNumbers } from './numbers';

describe('withoutNumbers', () => {
	it.each([
		['(heute Nr.1458 腰 /yāo/)', '(heute 腰 /yāo/)'],
		['(vgl. Nr.847 域 /yù/ „Region“)', '(vgl. 域 /yù/ „Region“)'],
		['„Banner“: Nr.549 族 /zú/ Nr.553 施 /shī/', '„Banner“: 族 /zú/ 施 /shī/'],
		['出 Nr.28) ein', '出) ein']
	])('leaves out a number beside its character: %s', (text, rest) => {
		expect(withoutNumbers(text)).toBe(rest);
	});

	it.each([
		['beenden“ (Nr.42). Schrift', 'beenden“. Schrift'],
		['云 („Wolken“, Nr.692) ersetzt', '云 („Wolken“) ersetzt'],
		['verbinden“, Nr,171) entstanden', 'verbinden“) entstanden'],
		['直 /zhí/ (Nr.255, „Auge“ 目)', '直 /zhí/ („Auge“ 目)'],
		['加 („hinzufügen“; Nr.166 – in Südchina)', '加 („hinzufügen“ – in Südchina)'],
		['selteneren (Nr.897 !) 谢', 'selteneren 谢']
	])('leaves out the punctuation of a number: %s', (text, rest) => {
		expect(withoutNumbers(text)).toBe(rest);
	});

	it.each([
		['(ursprünglich 㠯, siehe Nr.23).', '(ursprünglich 㠯).'],
		['Phonetikum 義 ↓ 义 /yì/ (vgl. Nr.208).', 'Phonetikum 義 ↓ 义 /yì/.'],
		['machen“ (vgl. auch Nr.129) mit', 'machen“ mit'],
		['圆 /yuán/, vgl. Nr.200 u. 1145) wird', '圆 /yuán/) wird']
	])('leaves out a reference that is only a number: %s', (text, rest) => {
		expect(withoutNumbers(text)).toBe(rest);
	});

	it('keeps other numbers', () => {
		const text = 'Seit 2000 Jahren (13.-11.Jh. v.u.Z.) von 15 auf 6 Striche gekürzt.';
		expect(withoutNumbers(text)).toBe(text);
	});
});
