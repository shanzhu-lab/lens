/** An upright rectangle in the pixels of the picture. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A run of text on one line or in one column, with the confidence of its reading from 0 to 1. */
export interface Piece {
	text: string;
	box: Box;
	confidence: number;
}

const TALL = 1.5;
const NARROW_CHARACTER = 0.55;
const MARGIN = 0.25;

/** Whether a piece is a column, read from top to bottom. */
export function isVertical({ text, box }: Piece): boolean {
	return [...text].length > 1 && box.height >= TALL * box.width;
}

function byColumn(a: Piece, b: Piece): number {
	return b.box.x + b.box.width - (a.box.x + a.box.width) || a.box.y - b.box.y;
}

function inRows(pieces: Piece[]): Piece[] {
	const middle = ({ box }: Piece) => box.y + box.height / 2;
	const rows: Piece[][] = [];
	for (const piece of [...pieces].sort((a, b) => middle(a) - middle(b))) {
		const row = rows.at(-1);
		const first = row?.[0];
		if (row && first && middle(piece) - middle(first) < Math.min(first.box.height, piece.box.height) / 2) {
			row.push(piece);
		} else {
			rows.push([piece]);
		}
	}
	return rows.flatMap((row) => row.sort((a, b) => a.box.x - b.box.x));
}

/**
 * The pieces in the order they are read.
 * Columns go from right to left if most pieces are vertical, rows from top to bottom otherwise.
 */
export function inReadingOrder(pieces: Piece[]): Piece[] {
	const vertical = pieces.filter(isVertical).length;
	return vertical > pieces.length / 2 ? [...pieces].sort(byColumn) : inRows(pieces);
}

function lengthOf(text: string): number {
	let length = 0;
	for (const character of text) length += /[\u0020-\u024f]/.test(character) ? NARROW_CHARACTER : 1;
	return length;
}

/**
 * Where the characters from `start` up to `end` of the piece's text sit.
 * Estimated from their widths and from the margin the detector leaves at both ends of a box.
 */
export function locate(piece: Piece, start: number, end: number): Box {
	const { text, box } = piece;
	if (start < 0 || end > text.length || start >= end) {
		throw new RangeError(`No characters from ${start} to ${end} in "${text}"`);
	}
	const total = lengthOf(text);
	const from = lengthOf(text.slice(0, start)) / total;
	const share = lengthOf(text.slice(start, end)) / total;
	const margin = MARGIN * Math.min(box.width, box.height);
	const width = box.width - 2 * margin;
	const height = box.height - 2 * margin;
	return isVertical(piece)
		? { ...box, y: box.y + margin + from * height, height: share * height }
		: { ...box, x: box.x + margin + from * width, width: share * width };
}
