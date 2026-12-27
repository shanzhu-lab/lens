const LONGEST_SIDE = 2560;

interface Size {
	width: number;
	height: number;
}

interface Area extends Size {
	x: number;
	y: number;
}

/** The live image of the camera on the back of the phone. */
export class Camera {
	readonly #video: HTMLVideoElement;

	private constructor(video: HTMLVideoElement) {
		this.#video = video;
	}

	/** Asks for the camera and shows its image in the video element. The signal turns the camera off, also while it opens. */
	static async open(video: HTMLVideoElement, signal?: AbortSignal): Promise<Camera> {
		const stream = await navigator.mediaDevices.getUserMedia({
			audio: false,
			video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } }
		});
		const close = () => {
			for (const track of stream.getTracks()) track.stop();
			video.srcObject = null;
		};
		signal?.addEventListener('abort', close, { once: true });
		try {
			signal?.throwIfAborted();
			video.muted = true;
			video.playsInline = true;
			video.srcObject = stream;
			await video.play();
			signal?.throwIfAborted();
		} catch (error) {
			close();
			throw error;
		}
		return new Camera(video);
	}

	/** The size of the live image in pixels, as the phone is held now. */
	get resolution(): Size {
		return { width: this.#video.videoWidth, height: this.#video.videoHeight };
	}

	/** The live image as a picture, or a part of it. */
	shoot(part: Area = { x: 0, y: 0, ...this.resolution }): Promise<ImageBitmap> {
		return pictureOf(this.#video, this.resolution, part);
	}
}

/** A picture from an image file, upright. */
export async function openPicture(file: Blob): Promise<ImageBitmap> {
	const url = URL.createObjectURL(file);
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		const size = { width: image.naturalWidth, height: image.naturalHeight };
		return await pictureOf(image, size, { x: 0, y: 0, ...size });
	} finally {
		URL.revokeObjectURL(url);
	}
}

async function pictureOf(source: CanvasImageSource, size: Size, part: Area): Promise<ImageBitmap> {
	if (!(part.width > 0 && part.height > 0)) throw new Error('The picture is empty');
	const scale = Math.min(1, LONGEST_SIDE / Math.max(part.width, part.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(part.width * scale);
	canvas.height = Math.round(part.height * scale);
	const context = canvas.getContext('2d');
	if (!context) throw new Error('The browser gave no canvas for the picture');
	context.drawImage(source, -part.x * scale, -part.y * scale, size.width * scale, size.height * scale);
	return createImageBitmap(canvas);
}
