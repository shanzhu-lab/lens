/** A rectangle in the pixels of the page. */
export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * What is made of dough: a slab with holes cut out of it, a ball with a picture of cream dough pressed on, a letter,
 * or a flattened piece with round corners.
 */
type Shape = { holes: Rect[] } | { icon: string } | { letter: string; color: LetterColor } | { patty: PattyColor };

/** The dough of a letter. */
type LetterColor = keyof typeof LETTER_COLORS;

/** The dough of a flattened piece. */
type PattyColor = keyof typeof PATTY_COLORS;

const HOLES = 4;
const ROUNDING = 26;
const ICON = { grid: 24, share: 0.5, line: 2.7 };
const ICON_COLOR = [0.88, 0.78, 0.6] as const;
const LETTER = { share: 0.86, line: 0.012, weight: 600 };
const LETTER_COLORS = { cream: [0.6, 0.52, 0.39], green: [0.25, 0.37, 0.07] } as const;
const PATTY_COLORS = { cream: [0.65, 0.585, 0.42], green: [0.33, 0.47, 0.085] } as const;
const PATTY = { edge: 4, rounding: 44, reach: 24 };
const KINDS = { slab: 0, ball: 1, letter: 2, patty: 3 };

const vertexSource = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float density;
uniform int kind;
uniform int count;
uniform vec4 holes[${HOLES}];
uniform sampler2D picture;
uniform vec3 pressedColor;
out vec4 color;

const int SLAB = ${KINDS.slab};
const int LETTER = ${KINDS.letter};
const int PATTY = ${KINDS.patty};
const vec3 GRAPE = vec3(0.098, 0.046, 0.285);
const vec3 LIGHT = normalize(vec3(-0.50, -0.68, 0.95));

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	float top = mix(hash(i), hash(i + vec2(1, 0)), f.x);
	float bottom = mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x);
	return 2.0 * mix(top, bottom, f.y) - 1.0;
}

float fromBox(vec2 p, vec4 box, float rounding) {
	vec2 q = abs(p - box.xy - 0.5 * box.zw) - 0.5 * box.zw + rounding;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rounding;
}

float slab(vec2 p) {
	float near = 1e4;
	for (int i = 0; i < count; i++) {
		float other = fromBox(p, holes[i], ${ROUNDING}.0);
		float h = clamp(0.5 + 0.5 * (other - near) / 7.0, 0.0, 1.0);
		near = mix(other, near, h) - 7.0 * h * (1.0 - h);
	}
	return near;
}

float pressed(vec2 p) {
	float sum = 0.0, spread = kind == LETTER ? 0.4 : 0.55;
	for (int x = -2; x <= 2; x++)
		for (int y = -2; y <= 2; y++) sum += texture(picture, (p + spread * vec2(x, y)) / size).r;
	return sum / 25.0;
}

float depth(vec2 p) {
	if (kind == LETTER) return 4.0 * (pressed(p) - 0.45);
	if (kind == PATTY) {
		vec4 box = vec4(vec2(${PATTY.edge}.0), size - 2.0 * vec2(${PATTY.edge}.0));
		vec2 uneven = vec2(noise(p / 83.0 + 20.0), noise(p / 83.0 + 60.0));
		return -fromBox(p + 2.2 * uneven, box, min(${PATTY.rounding}.0, 0.42 * min(box.z, box.w)));
	}
	p += 1.5 * vec2(noise(p / 31.0), noise(p / 31.0 + 40.0)) + 0.5 * vec2(noise(p / 11.0 + 9.0), noise(p / 11.0 + 70.0));
	return kind == SLAB ? slab(p) : 0.5 * size.x - 1.5 - length(p - 0.5 * size);
}

float height(vec2 p) {
	float skin = 0.07 * noise(p / 2.9) + 0.035 * noise(p / 1.1);
	if (kind == LETTER) return 1.9 * smoothstep(0.1, 1.0, pressed(p)) + 0.3 * noise(p / 7.0) + skin;
	float inside = max(depth(p), 0.0);
	if (kind == PATTY) {
		float reach = min(${PATTY.reach}.0, 0.4 * min(size.x, size.y));
		float edge = 1.0 - clamp(inside / reach, 0.0, 1.0);
		float hands = 3.0 * noise(p / 71.0) + 0.7 * noise(p / 27.0 + 5.0);
		return 0.62 * reach * sqrt(1.0 - edge * edge) + hands * smoothstep(0.0, reach, inside) + 0.4 * skin;
	}
	float reach = kind == SLAB ? 10.0 : 0.36 * size.x;
	float slope = 1.0 - clamp(inside / reach, 0.0, 1.0);
	float body = (kind == SLAB ? 8.0 : 0.19 * size.x) * sqrt(1.0 - slope * slope);
	float kneaded = kind == SLAB ? 1.5 * noise(p / 52.0) + 0.55 * noise(p / 19.0 + 5.0) : 0.35 * noise(p / 13.0);
	return body + kneaded * smoothstep(0.0, 9.0, inside) + skin + (kind == SLAB ? 0.0 : 2.1 * smoothstep(0.1, 0.9, pressed(p)));
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, size.y * density - gl_FragCoord.y) / density;
	float inside = depth(p);
	float e = 0.45;
	vec3 normal = normalize(vec3(
		height(p - vec2(e, 0)) - height(p + vec2(e, 0)),
		height(p - vec2(0, e)) - height(p + vec2(0, e)),
		2.0 * e
	));
	float shape = kind == SLAB ? 0.0 : kind == LETTER || kind == PATTY ? 1.0 : smoothstep(0.35, 0.6, pressed(p));
	vec3 dough = mix(GRAPE, pressedColor, shape);
	float sun = max(dot(normal, LIGHT), 0.0);
	float sky = 0.5 - 0.5 * normal.y;
	float hollow = mix(0.55, 1.0, smoothstep(0.0, kind == SLAB ? 6.0 : kind == LETTER ? 1.5 : 7.0, inside));
	vec3 lit = dough * (1.30 * sun * vec3(1.0, 0.95, 0.87) + (0.30 + 0.34 * sky) * hollow * (kind == PATTY ? vec3(1.0, 0.93, 0.84) : vec3(0.92, 0.90, 1.0)));
	float gloss = pow(max(dot(normal, normalize(LIGHT + vec3(0, 0, 1))), 0.0), 26.0);
	lit += 0.045 * gloss * vec3(1.0, 0.95, 0.9);
	vec3 shown = mix(12.92 * lit, 1.055 * pow(lit, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lit));

	float solid = smoothstep(-0.5, 0.5, inside * density);
	float shadow = kind == SLAB ? 0.52 * smoothstep(-9.0, 3.0, depth(p + vec2(-3.0, -5.0))) : 0.0;
	color = vec4(shown * solid, solid + shadow * (1.0 - solid));
}`;

interface Table {
	gl: WebGL2RenderingContext;
	program: WebGLProgram;
}

let table: Table | undefined;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
	const shader = gl.createShader(type)!;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
		throw new Error(`The dough cannot be drawn: ${gl.getShaderInfoLog(shader)}`);
	}
	return shader;
}

/** The one WebGL canvas on which all dough is drawn, set up again if the system took it away. */
function tableOf(): Table {
	if (table && !table.gl.isContextLost()) return table;
	const gl = document.createElement('canvas').getContext('webgl2', { preserveDrawingBuffer: true });
	if (!gl) throw new Error('The dough cannot be drawn without WebGL');
	const program = gl.createProgram();
	gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
	gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
	gl.linkProgram(program);
	gl.useProgram(program);
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	table = { gl, program };
	return table;
}

/** A black picture with something white on it, which is pressed into dough. */
function drawPicture(
	width: number,
	height: number,
	draw: (context: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d')!;
	context.fillRect(0, 0, width, height);
	context.fillStyle = context.strokeStyle = '#fff';
	context.lineCap = context.lineJoin = 'round';
	draw(context);
	return canvas;
}

function drawIcon(context: CanvasRenderingContext2D, path: string): void {
	const { width, height } = context.canvas;
	const scale = (width * ICON.share) / ICON.grid;
	context.translate((width - ICON.grid * scale) / 2, (height - ICON.grid * scale) / 2);
	context.scale(scale, scale);
	context.lineWidth = ICON.line;
	context.stroke(new Path2D(path));
}

function drawLetter(context: CanvasRenderingContext2D, letter: string, family: string): void {
	const { width, height } = context.canvas;
	const size = Math.min(height * LETTER.share, width);
	context.font = `${LETTER.weight} ${size}px ${family}`;
	context.textAlign = 'center';
	context.lineWidth = size * LETTER.line;
	const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below } = context.measureText('国');
	const baseline = (height + above - below) / 2;
	context.fillText(letter, width / 2, baseline);
	context.strokeText(letter, width / 2, baseline);
}

function kindOf(shape: Shape): number {
	if ('holes' in shape) return KINDS.slab;
	if ('icon' in shape) return KINDS.ball;
	return 'letter' in shape ? KINDS.letter : KINDS.patty;
}

/** Draws dough over the whole of a canvas, at its size on the page. */
export function drawDough(canvas: HTMLCanvasElement, shape: Shape): void {
	const { clientWidth, clientHeight } = canvas;
	if (clientWidth === 0 || clientHeight === 0) return;
	const density = Math.min(devicePixelRatio, 3);
	const width = Math.round(clientWidth * density);
	const height = Math.round(clientHeight * density);
	const { gl, program } = tableOf();
	const holes = 'holes' in shape ? shape.holes : [];
	if (holes.length > HOLES) throw new Error(`Dough takes ${HOLES} holes and not ${holes.length}`);
	const uniform = (name: string) => gl.getUniformLocation(program, name);

	gl.canvas.width = width;
	gl.canvas.height = height;
	gl.viewport(0, 0, width, height);
	gl.uniform2f(uniform('size'), clientWidth, clientHeight);
	gl.uniform1f(uniform('density'), density);
	gl.uniform1i(uniform('kind'), kindOf(shape));
	gl.uniform1i(uniform('count'), holes.length);
	if ('patty' in shape) {
		gl.uniform3fv(uniform('pressedColor'), PATTY_COLORS[shape.patty]);
	} else if (!('holes' in shape)) {
		const picture = drawPicture(width, height, (context) => {
			if ('icon' in shape) drawIcon(context, shape.icon);
			else drawLetter(context, shape.letter, getComputedStyle(canvas).fontFamily);
		});
		gl.uniform3fv(uniform('pressedColor'), 'icon' in shape ? ICON_COLOR : LETTER_COLORS[shape.color]);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
	} else {
		gl.uniform4fv(
			uniform('holes'),
			holes.flatMap(({ x, y, width, height }) => [x, y, width, height])
		);
	}
	gl.drawArrays(gl.TRIANGLES, 0, 3);

	canvas.width = width;
	canvas.height = height;
	canvas.getContext('2d')!.drawImage(gl.canvas as HTMLCanvasElement, 0, 0);
}

/**
 * Draws dough over the whole of a canvas once the page is laid out, and again whenever the canvas has another size.
 * Safari can start Lens before its styles are loaded, when a canvas does not have its size yet.
 */
export function keepDrawn(shape: Shape): (canvas: HTMLCanvasElement) => () => void {
	return (canvas) => {
		const observer = new ResizeObserver(() => drawDough(canvas, shape));
		observer.observe(canvas);
		return () => observer.disconnect();
	};
}
