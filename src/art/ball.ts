/** How far the picture reaches from the middle of the ball, in radii of the ball. */
const REACH = 1.03;
const SIDE = 240;
const GRID = 24;
const FIELD = 128;
const STEP = 0.2;

const vertexSource = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 size;
uniform sampler2D strokes;
out vec4 color;

const int SAMPLES = 6;
const int BALL = 0, SIGN = 1;
const vec3 SKINS[2] = vec3[2](vec3(0.088, 0.034, 0.235), vec3(1.0, 0.810, 0.560));
const vec3 LIGHT = normalize(vec3(0.30, 0.72, 0.80));
const float SIGN_UNIT = 0.064, SIGN_LINE = 0.084;

float hash(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	vec4 near = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
	vec4 far = vec4(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)));
	vec4 z = mix(near, far, f.z);
	vec2 y = mix(z.xy, z.zw, f.y);
	return 2.0 * mix(y.x, y.y, f.x) - 1.0;
}

float raised(vec3 p) {
	if (p.z < 0.0) return 1.0;
	vec2 at = vec2(p.x, -p.y) / SIGN_UNIT / ${GRID}.0 + 0.5;
	float beside = texture(strokes, at).r * SIGN_UNIT;
	float above = length(p) - 1.012;
	return 0.8 * (length(vec2(beside, above)) - SIGN_LINE);
}

vec2 nearest(vec3 p) {
	float kneaded = 0.014 * noise(2.6 * p + 7.0) + 0.004 * noise(9.0 * p);
	float ball = length(p) - 1.0 - kneaded;
	float sign = raised(p) - 0.3 * kneaded;
	return sign < ball ? vec2(sign, SIGN) : vec2(ball, BALL);
}

vec3 normalAt(vec3 p) {
	vec2 e = vec2(1, -1) * 0.004;
	return normalize(
		e.xyy * nearest(p + e.xyy).x + e.yyx * nearest(p + e.yyx).x + e.yxy * nearest(p + e.yxy).x + e.xxx * nearest(p + e.xxx).x
	);
}

float lightOn(vec3 p) {
	float open = 1.0, t = 0.03;
	for (int i = 0; i < 20 && t < 1.2; i++) {
		float d = nearest(p + t * LIGHT).x;
		open = min(open, 0.5 + 0.5 * d / (0.16 * t));
		if (open < 0.0) break;
		t += clamp(d, 0.025, 0.12);
	}
	open = max(open, 0.0);
	return open * open * (3.0 - 2.0 * open);
}

float openness(vec3 p, vec3 normal) {
	float hidden = 0.0, weight = 1.0;
	for (int i = 1; i <= 5; i++) {
		float reach = 0.035 * float(i);
		hidden += weight * (reach - nearest(p + reach * normal).x);
		weight *= 0.75;
	}
	return clamp(1.0 - 2.6 * hidden, 0.0, 1.0);
}

vec3 shade(vec3 p, int skin) {
	vec3 normal = normalAt(p);
	float grain = noise(38.0 * p) + 0.6 * noise(83.0 * p);
	float open = openness(p, normal);
	float sun = clamp((dot(normal, LIGHT) + 0.25) / 1.25, 0.0, 1.0) * mix(0.25, 1.0, lightOn(p + 0.01 * normal));
	float sky = 0.5 + 0.5 * normal.y;
	float edge = pow(1.0 - max(normal.z, 0.0), 3.0);
	vec3 light = 0.86 * sun * vec3(1.0, 0.95, 0.87) + open * (0.24 + 0.16 * sky) * vec3(0.95, 0.94, 1.0);
	light += 0.16 * open * (1.0 - sky) * vec3(1.0, 0.80, 0.62);
	float gloss = pow(max(dot(normal, normalize(LIGHT + vec3(0, 0, 1))), 0.0), 22.0);
	vec3 lit = SKINS[skin] * light * (1.0 + 0.035 * grain);
	return lit + open * (0.035 * gloss + 0.10 * edge) * vec3(1.0, 0.86, 0.78);
}

vec4 look(vec2 at) {
	vec3 p = vec3(at, 1.6);
	for (int i = 0; i < 80 && p.z > -1.2; i++) {
		vec2 found = nearest(p);
		if (found.x < 0.0015) return vec4(shade(p, int(found.y)), 1.0);
		p.z -= 0.9 * found.x;
	}
	return vec4(0);
}

void main() {
	float radius = 0.5 * size.x / ${REACH};
	vec4 sum = vec4(0);
	for (int x = 0; x < SAMPLES; x++)
		for (int y = 0; y < SAMPLES; y++) {
			vec2 within = (vec2(x, y) + 0.5) / float(SAMPLES) - 0.5;
			vec2 at = (gl_FragCoord.xy + within) / radius;
			sum += look(at - ${REACH});
		}
	sum /= float(SAMPLES * SAMPLES);
	vec3 lit = sum.rgb / max(sum.a, 1e-4);
	vec3 shown = mix(12.92 * lit, 1.055 * pow(lit, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lit));
	color = vec4(shown * sum.a, sum.a);
}`;

type Point = [x: number, y: number];

/** The strokes of an SVG path as lines of points close to each other. Each stroke starts with an absolute M. */
function linesOf(path: string): Point[][] {
	return path.split(/(?=M)/).map((stroke) => {
		const element = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		element.setAttribute('d', stroke);
		const length = element.getTotalLength();
		const steps = Math.max(Math.ceil(length / STEP), 1);
		return Array.from({ length: steps + 1 }, (_, i) => {
			const { x, y } = element.getPointAtLength((length * i) / steps);
			return [x, y];
		});
	});
}

function distanceToLine([x, y]: Point, line: Point[]): number {
	let least = Infinity;
	for (let i = 1; i < line.length; i++) {
		const [fromX, fromY] = line[i - 1]!;
		const [toX, toY] = line[i]!;
		const [alongX, alongY] = [toX - fromX, toY - fromY];
		const share = ((x - fromX) * alongX + (y - fromY) * alongY) / (alongX ** 2 + alongY ** 2 || 1);
		const within = Math.min(Math.max(share, 0), 1);
		least = Math.min(least, Math.hypot(x - fromX - within * alongX, y - fromY - within * alongY));
	}
	return least;
}

/** How far each spot of the grid of an icon is from its strokes, from the top left, row by row. */
function distancesTo(path: string): Float32Array {
	const lines = linesOf(path);
	const placeOf = (index: number) => ((index + 0.5) * GRID) / FIELD;
	return Float32Array.from({ length: FIELD ** 2 }, (_, i) => {
		const spot: Point = [placeOf(i % FIELD), placeOf(Math.floor(i / FIELD))];
		return Math.min(...lines.map((line) => distanceToLine(spot, line)));
	});
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
	const shader = gl.createShader(type)!;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(`The ball cannot be drawn: ${gl.getShaderInfoLog(shader)}`);
	}
	return shader;
}

/** Draws a ball of dough with an icon of rolled cream dough on it, given as an SVG path. */
export function drawBall(icon: string): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SIDE;
	const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
	if (!gl) throw new Error('The ball cannot be drawn without WebGL');
	const program = gl.createProgram();
	gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
	gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
	gl.linkProgram(program);
	gl.useProgram(program);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FIELD, FIELD, 0, gl.RED, gl.FLOAT, distancesTo(icon));
	gl.uniform2f(gl.getUniformLocation(program, 'size'), SIDE, SIDE);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	return canvas;
}
