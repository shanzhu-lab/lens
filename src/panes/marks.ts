import { locate, type Box, type Piece } from '../ocr';
import type { Segment } from '../words';

/** A Chinese word in a picture and where it sits. */
export interface Mark {
	text: string;
	box: Box;
}

const LEAST_CONFIDENCE = 0.5;

/** The pieces without those read with little confidence. */
export function legible(pieces: Piece[]): Piece[] {
	return pieces.filter(({ confidence }) => confidence >= LEAST_CONFIDENCE);
}

/** The text of the legible pieces of a picture, each on a line of its own. */
export function linesOf(pieces: Piece[]): string {
	return legible(pieces)
		.map(({ text }) => text)
		.join('\n');
}

/** The Chinese words in the legible pieces of a picture, in reading order. */
export function marksOf(pieces: Piece[], split: (text: string) => Segment[]): Mark[] {
	return legible(pieces).flatMap((piece) =>
		split(piece.text)
			.filter(({ chinese }) => chinese)
			.map(({ text, start }) => ({ text, box: locate(piece, start, start + text.length) }))
	);
}

/** The place of the mark nearest to a point of the picture, if one is within reach. */
export function markNear(marks: Mark[], point: { x: number; y: number }, reach: number): number | undefined {
	let nearest: number | undefined;
	let least = reach;
	for (const [place, { box }] of marks.entries()) {
		const across = Math.max(box.x - point.x, 0, point.x - box.x - box.width);
		const down = Math.max(box.y - point.y, 0, point.y - box.y - box.height);
		const distance = Math.hypot(across, down);
		if (distance < least || (distance === least && nearest === undefined)) {
			least = distance;
			nearest = place;
		}
	}
	return nearest;
}
