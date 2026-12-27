/** A character in both its forms, which are the same for most. */
export interface Character {
	simplified: string;
	traditional: string;
}

/** Whether two characters are the same in both forms. */
export function isSameCharacter(a: Character, b: Character): boolean {
	return a.simplified === b.simplified && a.traditional === b.traditional;
}
