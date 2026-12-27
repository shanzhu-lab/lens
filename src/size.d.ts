declare module 'virtual:lens-size' {
	/** The bytes of everything that is loaded at the start, once unpacked. */
	export const unpacked: number;
	/** The bytes that go over the network for it, compressed. */
	export const download: number;
}
