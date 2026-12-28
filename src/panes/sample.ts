import { locate, type Piece } from '../ocr';
import { paintLetter } from './dough';

/** A picture whose text is known, so that nothing has to be recognized. */
export interface Sample {
	picture: ImageBitmap;
	pieces: Piece[];
}

const PICTURE = { width: 1386, height: 252 };
const SIGN: Piece = { text: '山竹很好吃', box: { x: 0, y: 0, ...PICTURE }, confidence: 1 };

/** Paints a few words to try in the tutorial, with nothing around them. */
export function paintSample(): Sample {
	const context = new OffscreenCanvas(PICTURE.width, PICTURE.height).getContext('2d');
	if (!context) throw new Error('The browser gave no canvas for the sample');
	for (const [place, letter] of [...SIGN.text].entries()) {
		paintLetter(context, letter, locate(SIGN, place, place + 1));
	}
	return { picture: context.canvas.transferToImageBitmap(), pieces: [SIGN] };
}
