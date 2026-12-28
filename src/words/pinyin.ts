const MARKS = ['\u0304', '\u0301', '\u030c', '\u0300'];
const NEUTRAL = 5;
const SYLLABLE = /([a-zü]+)([1-5])/gi;
const SPOKEN = /^[a-zü:]+[1-5]$/i;

function mark(letters: string, tone: number): string {
	if (tone === NEUTRAL) return letters;
	const lower = letters.toLowerCase();
	const open = lower.search(/[ae]/);
	const last = Math.max(...[...'iouü'].map((vowel) => lower.lastIndexOf(vowel)));
	const at = open >= 0 ? open : lower.includes('ou') ? lower.indexOf('o') : last;
	if (at < 0) return letters;
	return (letters.slice(0, at + 1) + MARKS[tone - 1] + letters.slice(at + 1)).normalize('NFC');
}

/** Pinyin with its tones as marks, from pinyin as CEDICT writes it, with numbers and `u:`. */
export function withToneMarks(numbered: string): string {
	return numbered
		.replace(/u:/g, 'ü')
		.replace(/U:/g, 'Ü')
		.replace(SYLLABLE, (_, letters: string, tone: string) => mark(letters, Number(tone)));
}

/** The syllables with a tone in pinyin as CEDICT writes it, without letters, digits and punctuation, with tone marks. */
export function syllablesOf(numbered: string): string[] {
	return numbered
		.split(' ')
		.filter((part) => SPOKEN.test(part))
		.map(withToneMarks);
}
