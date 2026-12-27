import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('virtual:lens-size', () => ({ unpacked: 8 }));

type Source = ReadableStreamDefaultController<Uint8Array>;

describe('load', () => {
	let sources: Map<string, Source>;
	let load: typeof import('./load').load;
	let followLoading: typeof import('./load').followLoading;

	const send = (url: string, text: string) => sources.get(url)!.enqueue(new TextEncoder().encode(text));

	beforeEach(async () => {
		vi.useFakeTimers();
		vi.resetModules();
		sources = new Map();
		vi.stubGlobal('fetch', async (url: string, { signal }: { signal: AbortSignal }) => {
			if (url.endsWith('missing')) return new Response(null, { status: 404 });
			const body = new ReadableStream<Uint8Array>({
				start(source) {
					sources.set(url, source);
					signal.addEventListener('abort', () => source.error(new DOMException('Aborted', 'AbortError')));
				}
			});
			return new Response(body);
		});
		({ load, followLoading } = await import('./load'));
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it('gives the whole file and the share that has arrived', async () => {
		const shares: number[] = [];
		followLoading((share) => shares.push(share));
		const loaded = load('a');
		await vi.advanceTimersByTimeAsync(0);
		send('/a', '12');
		await vi.advanceTimersByTimeAsync(0);
		send('/a', '345678');
		sources.get('/a')!.close();
		expect(await (await loaded).text()).toBe('12345678');
		expect(shares).toEqual([0.25, 1]);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('rejects every pending file once nothing arrives', async () => {
		const stalled = Promise.all([
			expect(load('a')).rejects.toThrow('Loading stalled'),
			expect(load('b')).rejects.toThrow('Loading stalled')
		]);
		await vi.advanceTimersByTimeAsync(30_000);
		await stalled;
		expect(vi.getTimerCount()).toBe(0);
	});

	it('waits for a file as long as another one arrives', async () => {
		const settled = vi.fn();
		const waiting = load('a').finally(settled);
		void load('b').catch(() => undefined);
		await vi.advanceTimersByTimeAsync(20_000);
		send('/b', '1');
		await vi.advanceTimersByTimeAsync(20_000);
		expect(settled).not.toHaveBeenCalled();
		send('/a', '2');
		sources.get('/a')!.close();
		expect(await (await waiting).text()).toBe('2');
	});

	it('rejects a file that is missing', async () => {
		await expect(load('missing')).rejects.toThrow('/missing could not be loaded (404)');
	});
});
