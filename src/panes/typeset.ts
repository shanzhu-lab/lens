import type { Area, Point } from './view';
import type { Run } from './writing';

/** The characters of a text that leave a mark on the page. */
export function lettersOf(text: string): Run[] {
	return [...text.matchAll(/\S/gu)].map(({ 0: letter, index }) => ({ start: index, end: index + letter.length }));
}

/**
 * The letter at a point, or the last one before it in reading order, or else the first one.
 * The areas of the letters in a line are as high as the line, and only few of them are asked for.
 */
export function letterAt(letters: Run[], { x, y }: Point, areaOf: (letter: Run) => Area): Run | undefined {
	let least = 0;
	let greatest = letters.length - 1;
	while (least < greatest) {
		const middle = Math.ceil((least + greatest) / 2);
		const area = areaOf(letters[middle]!);
		const passed = y >= area.y + area.height || (y >= area.y && x >= area.x);
		if (passed) least = middle;
		else greatest = middle - 1;
	}
	return letters[least];
}

/** Where a run of the text in an element is on the page. It ends with the text if that is shorter. */
export function rangeOf(element: HTMLElement, { start, end }: Run): Range {
	const range = new Range();
	range.selectNodeContents(element);
	const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	let before = 0;
	for (let node = nodes.nextNode(); node instanceof Text; node = nodes.nextNode()) {
		const after = before + node.length;
		if (before <= start && start <= after) range.setStart(node, start - before);
		if (before <= end && end <= after) {
			range.setEnd(node, end - before);
			break;
		}
		before = after;
	}
	return range;
}

/** Areas of text in reading order, joined where they follow each other in a line. */
export function inLines(areas: Area[]): Area[] {
	const lines: Area[] = [];
	for (const { x, y, width, height } of areas) {
		const line = lines.at(-1);
		if (line && y < line.y + line.height / 2) line.width = Math.max(line.width, x + width - line.x);
		else if (width > 0) lines.push({ x, y, width, height });
	}
	return lines;
}

/** The areas of a run of the text in an element, one for each line, in the pixels of the window. */
export function areasOf(element: HTMLElement, run: Run): Area[] {
	return inLines([...rangeOf(element, run).getClientRects()]);
}

/** The run of the text in an element that is selected, or undefined if nothing of it is. */
export function runOf(element: HTMLElement, selection: Selection): Run | undefined {
	if (selection.isCollapsed || selection.rangeCount === 0) return undefined;
	const selected = selection.getRangeAt(0);
	if (!element.contains(selected.commonAncestorContainer)) return undefined;
	const before = new Range();
	before.selectNodeContents(element);
	before.setEnd(selected.startContainer, selected.startOffset);
	const start = before.toString().length;
	return { start, end: start + selected.toString().length };
}
