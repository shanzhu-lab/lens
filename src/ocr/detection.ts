import type * as ort from 'onnxruntime-web';
import type { DetectionOptions } from 'ppu-paddle-ocr/web';

const LEAST_PROBABILITY = 0.3;

/**
 * How text is looked for in a picture.
 * The model sees a large character whole at this size, and the padding makes up for the edges `withoutDoubt` cuts off.
 */
export const DETECTION: DetectionOptions = {
	maxSideLength: 1280,
	paddingVertical: 0.6,
	paddingHorizontal: 0.8
};

/**
 * The detection session with its doubtful pixels cleared.
 * The library takes every pixel above zero for text, and the faint ones around large characters
 * join into boxes as large as the picture.
 */
export function withoutDoubt(session: ort.InferenceSession): ort.InferenceSession {
	const run = session.run.bind(session);
	session.run = async (feeds: ort.InferenceSession.FeedsType) => {
		const outputs = await run(feeds);
		for (const { data } of Object.values(outputs)) {
			if (!(data instanceof Float32Array)) throw new Error('The detection model gave no probabilities');
			for (const [pixel, probability] of data.entries()) {
				if (probability < LEAST_PROBABILITY) data[pixel] = 0;
			}
		}
		return outputs;
	};
	return session;
}
