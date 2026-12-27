import { unpacked } from 'virtual:lens-size';
import { Patience } from './patience';

const STALLED_AFTER = 30;

const pending = new Set<AbortController>();
const followers = new Set<(share: number) => void>();
let patience: Patience | undefined;
let received = 0;

function giveUp(): void {
	for (const load of pending) load.abort(new Error('Loading stalled. Check the connection and reload the page.'));
}

function begin(): AbortController {
	const load = new AbortController();
	if (pending.size === 0) patience = new Patience(STALLED_AFTER, giveUp);
	pending.add(load);
	return load;
}

function end(load: AbortController): void {
	pending.delete(load);
	if (pending.size === 0) patience?.stop();
}

function count(bytes: number): void {
	patience?.renew();
	received += bytes;
	for (const follower of followers) follower(Math.min(1, received / unpacked));
}

/** Calls the follower with the share of the files of the start that has arrived, from 0 to 1, whenever it grows. */
export function followLoading(follower: (share: number) => void): void {
	followers.add(follower);
}

/**
 * The complete response to one of Lens's own files, named by its URL.
 * It rejects when nothing arrives for a while, of this file or any other that is loading.
 */
export async function loadUrl(url: string): Promise<Response> {
	const load = begin();
	try {
		const response = await fetch(url, { signal: load.signal });
		if (!response.ok) throw new Error(`${url} could not be loaded (${response.status})`);
		if (!response.body) throw new Error(`${url} is empty`);
		const reader = response.body.getReader();
		const chunks: Uint8Array<ArrayBuffer>[] = [];
		for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
			chunks.push(chunk.value);
			count(chunk.value.length);
		}
		return new Response(new Blob(chunks));
	} catch (error) {
		throw load.signal.aborted ? load.signal.reason : error;
	} finally {
		end(load);
	}
}

/** The complete response to one of Lens's own files, named by its path in `static/`. */
export function load(path: string): Promise<Response> {
	return loadUrl(`${import.meta.env.BASE_URL}${path}`);
}
