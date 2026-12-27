function letters(text: string): string[] {
	return [...text.normalize('NFKC').replace(/\s/g, '')];
}

function distance(from: string[], to: string[]): number {
	let previous = Array.from({ length: to.length + 1 }, (_, column) => column);
	for (const [row, letter] of from.entries()) {
		const current = [row + 1];
		for (const [column, other] of to.entries()) {
			current.push(
				Math.min(previous[column + 1]! + 1, current[column]! + 1, previous[column]! + (letter === other ? 0 : 1))
			);
		}
		previous = current;
	}
	return previous.at(-1)!;
}

/** How many characters a text has, and how many of them a reading of it got right. Spaces do not count. */
export function compare(text: string, reading: string): { total: number; correct: number } {
	const expected = letters(text);
	if (expected.length === 0) throw new Error('There is no text to compare the reading with');
	return {
		total: expected.length,
		correct: Math.max(0, expected.length - distance(expected, letters(reading)))
	};
}
