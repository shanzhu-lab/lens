import { isVertical, locate, type Piece } from '../ocr';
import { legible } from './marks';
import type { Point } from './view';

/** From where to where something reaches in one direction, in pixels of the pane. */
interface Span {
	from: number;
	to: number;
}

/** A piece as it is painted over, by its extent along the text and across it, in pixels of the pane. */
interface Row {
	piece: Piece;
	vertical: boolean;
	along: Span;
	across: Span;
}

const STEP = 3;
const REACH = 16;
const FAR = 32;
const OFF_CENTER = 4;
const CHANGE_OF_ROW = 400;
const LEAST_SHARE = 1 / 3;

function middleOf({ from, to }: Span): number {
	return (from + to) / 2;
}

function sizeOf({ from, to }: Span): number {
	return to - from;
}

function overlapOf(a: Span, b: Span): number {
	return Math.min(a.to, b.to) - Math.max(a.from, b.from);
}

function outside({ from, to }: Span, at: number): number {
	return Math.max(from - at, 0, at - to);
}

function rowOf(piece: Piece, scale: number): Row {
	const { x, y, width, height } = piece.box;
	const across = { from: y * scale, to: (y + height) * scale };
	const along = { from: x * scale, to: (x + width) * scale };
	const vertical = isVertical(piece);
	return vertical ? { piece, vertical, along: across, across: along } : { piece, vertical, along, across };
}

function alongOf({ vertical }: Row, { x, y }: Point): number {
	return vertical ? y : x;
}

function acrossOf({ vertical }: Row, { x, y }: Point): number {
	return vertical ? x : y;
}

function distanceOf(row: Row, point: Point): number {
	return Math.hypot(outside(row.along, alongOf(row, point)), outside(row.across, acrossOf(row, point)));
}

/** What it costs a line to be at a point while it follows a row, for each pixel of its length. */
function strayingOf(row: Row, point: Point): number {
	const offCenter = Math.abs(acrossOf(row, point) - middleOf(row.across)) / (sizeOf(row.across) / 2);
	return Math.min(FAR, distanceOf(row, point) + OFF_CENTER * Math.min(1, offCenter));
}

/** What it costs a line to go on from one row to another, which is little between pieces side by side. */
function changeOf(a: Row, b: Row): number {
	if (a.vertical !== b.vertical) return CHANGE_OF_ROW;
	const apart = Math.abs(middleOf(a.across) - middleOf(b.across));
	return CHANGE_OF_ROW * Math.min(1, apart / Math.min(sizeOf(a.across), sizeOf(b.across)));
}

/** Points at equal steps along a line, so that its length counts and not how fast it was painted. */
function stepsOf(line: Point[]): Point[] {
	const [first, ...rest] = line;
	if (!first) return [];
	const points = [first];
	let last = first;
	for (const next of rest) {
		const start = last;
		const length = Math.hypot(next.x - start.x, next.y - start.y);
		for (let gone = STEP; gone <= length; gone += STEP) {
			const share = gone / length;
			last = { x: start.x + share * (next.x - start.x), y: start.y + share * (next.y - start.y) };
			points.push(last);
		}
	}
	return points;
}

/** The row a line follows at each of its points, where the costs of straying and of changing rows are least. */
function follow(points: Point[], rows: Row[]): Row[] {
	let costs = rows.map(() => 0);
	const origins: number[][] = [];
	for (const point of points) {
		const reached = rows.map((row) => {
			let origin = 0;
			let least = Infinity;
			for (const [index, other] of rows.entries()) {
				const cost = costs[index]! + changeOf(other, row);
				if (cost < least) [origin, least] = [index, cost];
			}
			return { origin, cost: least + STEP * strayingOf(row, point) };
		});
		costs = reached.map(({ cost }) => cost);
		origins.push(reached.map(({ origin }) => origin));
	}
	let index = costs.indexOf(Math.min(...costs));
	return origins
		.reverse()
		.map((origin) => {
			const row = rows[index]!;
			index = origin[index]!;
			return row;
		})
		.reverse();
}

/** The parts of rows a line covers, one for each time it follows a row. */
function covered(points: Point[], rows: Row[]): { row: Row; span: Span }[] {
	const parts: { row: Row; span: Span }[] = [];
	let before: Row | undefined;
	let part: { row: Row; span: Span } | undefined;
	for (const [index, row] of follow(points, rows).entries()) {
		const point = points[index]!;
		if (row !== before) part = undefined;
		before = row;
		if (distanceOf(row, point) > REACH) continue;
		const at = alongOf(row, point);
		if (part) {
			part.span = { from: Math.min(part.span.from, at), to: Math.max(part.span.to, at) };
		} else {
			part = { row, span: { from: at, to: at } };
			parts.push(part);
		}
	}
	return parts;
}

/** Where each character of a row sits along it, by the place it starts at in the text. */
function charactersOf({ piece, vertical }: Row, scale: number): Map<number, Span> {
	const spans = new Map<number, Span>();
	let start = 0;
	for (const { length } of piece.text) {
		const { x, y, width, height } = locate(piece, start, start + length);
		const [from, size] = vertical ? [y, height] : [x, width];
		spans.set(start, { from: from * scale, to: (from + size) * scale });
		start += length;
	}
	return spans;
}

/** The characters a covered part takes: those covered well, or else the one at its middle. */
function takenBy(span: Span, characters: Map<number, Span>): number[] {
	const places = [...characters];
	const well = places.filter(([, own]) => overlapOf(own, span) >= LEAST_SHARE * sizeOf(own));
	const taken = well.length > 0 ? well : places.filter(([, own]) => outside(own, middleOf(span)) === 0).slice(0, 1);
	return taken.map(([start]) => start);
}

/**
 * The text under a line that is painted over a picture, in reading order, with a space for each character left out.
 * The line belongs to the rows it follows. Straying into the next row for a moment takes nothing from there,
 * and neither does touching the edge of a character. The line is in the pixels of the picture, drawn at `scale`.
 */
export function textUnder(pieces: Piece[], line: Point[], scale: number): string {
	const points = stepsOf(line.map(({ x, y }) => ({ x: x * scale, y: y * scale })));
	const read = legible(pieces);
	const rows = read
		.map((piece) => rowOf(piece, scale))
		.filter((row) => points.some((point) => distanceOf(row, point) <= REACH));
	const taken = new Map<Piece, Set<number>>();
	for (const { row, span } of rows.length > 0 ? covered(points, rows) : []) {
		const starts = takenBy(span, charactersOf(row, scale));
		taken.set(row.piece, new Set([...(taken.get(row.piece) ?? []), ...starts]));
	}
	return read
		.map((piece) => {
			let start = 0;
			return [...piece.text]
				.map((character) => {
					const own = taken.get(piece)?.has(start) ? character : ' ';
					start += character.length;
					return own;
				})
				.join('');
		})
		.join('');
}
