const NUMBER = String.raw`Nr[.,]\s?\d+(?: u\. \d+)?(?:\s?!)?`;
const REFERENCE = String.raw`(?:(?:[Vv]gl\.|s\.|siehe)(?: auch)? )?${NUMBER}`;

const FIRST_IN_BRACKETS = new RegExp(String.raw`(?<=\()${REFERENCE}[,;:] `, 'g');
const ALONE_IN_BRACKETS = new RegExp(String.raw` ?\(${REFERENCE}\)`, 'g');
const AFTER_CHARACTER = new RegExp(String.raw`[.,;:]? ${REFERENCE}(?=[),;:.]| [–)]| und |$)`, 'g');
const BEFORE_CHARACTER = new RegExp(String.raw`${NUMBER} `, 'g');

/**
 * A text of Guder's without the frequency numbers he gives with the characters he mentions.
 * A reference that is only a number, as in "siehe Nr.23", is left out whole.
 */
export function withoutNumbers(text: string): string {
	return [FIRST_IN_BRACKETS, ALONE_IN_BRACKETS, AFTER_CHARACTER, BEFORE_CHARACTER].reduce(
		(rest, number) => rest.replace(number, ''),
		text
	);
}
