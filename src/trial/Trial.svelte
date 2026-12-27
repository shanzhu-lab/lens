<script lang="ts">
	import { Camera, openPicture } from '../camera';
	import { Recognizer, type Piece, type Setup } from '../ocr';
	import { compare } from './accuracy';
	import { samples, type Sample } from './samples';

	const LOG = 'lens-trial-log';
	const query = new URLSearchParams(location.search);
	const setup: Setup = {
		model: query.get('model') === 'tiny' ? 'tiny' : 'small',
		threads: Number(query.get('threads') ?? 1)
	};
	const facts = [
		import.meta.env.MODE === 'webgpu' ? 'webgpu' : 'wasm',
		setup.model,
		`${setup.threads} threads`,
		crossOriginIsolated ? 'isolated' : 'not isolated'
	].join(', ');

	let log = $state(localStorage.getItem(LOG) ?? '');
	let status = $state('loading models');
	let pieces = $state<Piece[]>([]);
	let canvas: HTMLCanvasElement;
	let video: HTMLVideoElement;
	let camera = $state<Camera>();

	const loading = performance.now();
	const recognizer = new Recognizer(setup);
	recognizer.ready.then(
		() => {
			status = 'ready';
			write(`${facts}: loaded in ${since(loading)}`);
		},
		(error: unknown) => (status = String(error))
	);

	function since(start: number): string {
		return `${Math.round(performance.now() - start)} ms`;
	}

	function write(line: string): void {
		log = `${line}\n${log}`;
		localStorage.setItem(LOG, log);
	}

	function draw(picture: ImageBitmap): void {
		canvas.width = picture.width;
		canvas.height = picture.height;
		canvas.getContext('2d')!.drawImage(picture, 0, 0);
	}

	function mark(found: Piece[]): void {
		const context = canvas.getContext('2d')!;
		context.strokeStyle = 'red';
		context.lineWidth = Math.max(2, canvas.width / 400);
		for (const { box } of found) context.strokeRect(box.x, box.y, box.width, box.height);
	}

	async function read(name: string, picture: ImageBitmap): Promise<string> {
		draw(picture);
		const size = `${picture.width}×${picture.height}`;
		const start = performance.now();
		pieces = await recognizer.read(picture);
		write(`${name}: ${size}, ${pieces.length} pieces, ${since(start)}`);
		mark(pieces);
		return pieces.map(({ text }) => text).join('\n');
	}

	async function attempt(task: () => Promise<unknown>): Promise<void> {
		status = 'reading';
		try {
			await task();
			status = 'ready';
		} catch (error) {
			status = String(error);
			write(status);
		}
	}

	async function openFile(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
		const file = event.currentTarget.files?.[0];
		if (file) await attempt(async () => read(file.name, await openPicture(file)));
	}

	async function openCamera(): Promise<void> {
		await attempt(async () => {
			camera = await Camera.open(video);
			write(`camera: ${camera.resolution.width}×${camera.resolution.height}`);
		});
	}

	async function shoot(): Promise<void> {
		await attempt(async () => {
			if (!camera) throw new Error('The camera is not open');
			await read('photo', await camera.shoot());
		});
	}

	async function readSample({ url, kind, name }: Sample): Promise<string> {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url} answers ${response.status}`);
		return read(`${kind}/${name}`, await openPicture(await response.blob()));
	}

	async function measure(): Promise<void> {
		const kinds = new Map<string, { total: number; correct: number }>();
		for (const sample of samples) {
			const { total, correct } = compare(sample.text, await readSample(sample));
			const sum = kinds.get(sample.kind) ?? { total: 0, correct: 0 };
			kinds.set(sample.kind, { total: sum.total + total, correct: sum.correct + correct });
			write(`${sample.kind}/${sample.name}: ${correct} of ${total}`);
		}
		for (const [kind, { total, correct }] of kinds) {
			write(`${kind}: ${((100 * correct) / total).toFixed(1)} % of ${total} characters`);
		}
	}

	async function endure(): Promise<void> {
		for (let round = 0; round < 40; round++) {
			await readSample(samples[round % samples.length]!);
		}
	}

	function clear(): void {
		log = '';
		localStorage.removeItem(LOG);
	}
</script>

<header>
	<button onclick={openCamera}>Camera</button>
	{#if camera}
		<button onclick={shoot}>Shoot</button>
	{/if}
	<input type="file" accept="image/*" aria-label="Picture" onchange={openFile} />
	{#if samples.length > 0}
		<button onclick={() => attempt(measure)}>Accuracy of {samples.length}</button>
		<button onclick={() => attempt(endure)}>40 in a row</button>
	{/if}
	<button onclick={clear}>Clear log</button>
</header>
<p>{facts}: {status}</p>
<video bind:this={video} hidden={!camera} muted playsinline></video>
<canvas bind:this={canvas}></canvas>
<table>
	<tbody>
		{#each pieces as { text, confidence }, index (index)}
			<tr>
				<td>{confidence.toFixed(2)}</td>
				<td lang="zh">{text}</td>
			</tr>
		{/each}
	</tbody>
</table>
<pre>{log}</pre>

<style>
	:global(body) {
		font: 16px/1.4 system-ui;
		margin: 0.5rem;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	video,
	canvas {
		max-width: 100%;
		max-height: 60vh;
	}
	pre {
		white-space: pre-wrap;
	}
</style>
