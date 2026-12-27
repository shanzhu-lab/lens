/** A picture with the text it shows, and the kind of text it stands for. */
export interface Sample {
	name: string;
	kind: string;
	url: string;
	text: string;
}

const pictures = import.meta.glob<string>('/trial/*/*.{jpg,jpeg,png,webp}', {
	eager: true,
	query: '?url',
	import: 'default'
});
const texts = import.meta.glob<string>('/trial/*/*.txt', {
	eager: true,
	query: '?raw',
	import: 'default'
});

/** The pictures in `trial/<kind>/`, each with its text in a file of the same name. */
export const samples: Sample[] = Object.entries(pictures).map(([path, url]) => {
	const text = texts[path.replace(/\.\w+$/, '.txt')];
	if (text === undefined) throw new Error(`${path} has no text file beside it`);
	const [, , kind, name] = path.split('/');
	return { name: name!, kind: kind!, url, text };
});
