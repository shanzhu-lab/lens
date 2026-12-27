import type { InferenceSession } from 'onnxruntime-web';
import { describe, expect, it } from 'vitest';
import { withoutDoubt } from './detection';

function sessionGiving(data: unknown): InferenceSession {
	return { run: async () => ({ map: { data } }) } as unknown as InferenceSession;
}

describe('withoutDoubt', () => {
	it('clears the faint pixels and keeps the others', async () => {
		const { map } = await withoutDoubt(sessionGiving(new Float32Array([0.004, 0.25, 0.5, 1]))).run({});
		expect([...(map!.data as Float32Array)]).toEqual([0, 0, 0.5, 1]);
	});

	it('rejects an output that is not probabilities', async () => {
		await expect(withoutDoubt(sessionGiving(new Uint8Array([1]))).run({})).rejects.toThrow('no probabilities');
	});
});
