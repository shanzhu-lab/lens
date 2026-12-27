function installed(registration: ServiceWorkerRegistration): Promise<void> {
	const { installing } = registration;
	if (!installing) return Promise.resolve();
	return new Promise((resolve, reject) => {
		installing.addEventListener('statechange', () => {
			if (installing.state === 'redundant') reject(new Error('Not everything could be stored for offline use'));
			else if (installing.state !== 'installing') resolve();
		});
	});
}

function canStore(): boolean {
	return import.meta.env.PROD && 'serviceWorker' in navigator;
}

/** Whether an earlier visit stored Lens on this device. */
export async function isStored(): Promise<boolean> {
	if (!canStore()) return false;
	const registration = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
	return !!registration?.active;
}

/**
 * Stores Lens on this device, so that it starts without a connection.
 * Does nothing where it cannot be stored: on the development server, and in a browser without service workers.
 */
export async function storeForOffline(): Promise<void> {
	if (!canStore()) return;
	await installed(await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`));
	await navigator.storage.persist();
}
