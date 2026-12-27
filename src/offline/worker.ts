/// <reference lib="webworker" />

declare const __LENS_FILES__: Record<string, string>;

const worker = self as unknown as ServiceWorkerGlobalScope;
const CACHE = 'lens';
const START = 'index.html';

const urlOf = (path: string) => new URL(path, worker.registration.scope).href;
const versions = new Map(Object.entries(__LENS_FILES__).map(([path, hash]) => [urlOf(path), `${urlOf(path)}?${hash}`]));

async function fetchInto(cache: Cache, url: string, version: string): Promise<Response> {
	const response = await fetch(url, { cache: 'no-cache' });
	if (!response.ok) throw new Error(`${url} answers ${response.status}`);
	await cache.put(version, response.clone());
	return response;
}

async function storeAll(): Promise<void> {
	const cache = await caches.open(CACHE);
	const stored = new Set((await cache.keys()).map(({ url }) => url));
	for (const [url, version] of versions) if (!stored.has(version)) await fetchInto(cache, url, version);
}

async function dropOld(): Promise<void> {
	const cache = await caches.open(CACHE);
	const current = new Set(versions.values());
	for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
}

async function answer(url: string, version: string): Promise<Response> {
	const cache = await caches.open(CACHE);
	return (await cache.match(version)) ?? fetchInto(cache, url, version);
}

worker.addEventListener('install', (event) => event.waitUntil(storeAll()));
worker.addEventListener('activate', (event) => event.waitUntil(dropOld()));
worker.addEventListener('fetch', (event) => {
	const { request } = event;
	const url =
		request.mode === 'navigate' && request.url.startsWith(worker.registration.scope) ? urlOf(START) : request.url;
	const version = versions.get(url);
	if (request.method === 'GET' && version) event.respondWith(answer(url, version));
});
