/** A point, in the pixels of the picture or of the pane. */
export interface Point {
	x: number;
	y: number;
}

/** The size of the picture or of the pane. */
export interface Size {
	width: number;
	height: number;
}

/** A part of the picture. */
export interface Area extends Point, Size {}

/**
 * How a picture is looked at: the point of it in the middle of the pane,
 * and how much larger it is than when it just fits. It holds for a pane of any size.
 */
export interface View extends Point {
	zoom: number;
}

/** Where the picture is drawn in the pane. */
export interface Placement {
	scale: number;
	left: number;
	top: number;
}

const GREATEST_ZOOM = 10;

function clamp(value: number, least: number, greatest: number): number {
	return Math.min(greatest, Math.max(least, value));
}

function scaleOf(zoom: number, picture: Size, pane: Size): number {
	return zoom * Math.min(pane.width / picture.width, pane.height / picture.height);
}

function confine(middle: number, picture: number, shown: number): number {
	return shown >= picture ? picture / 2 : clamp(middle, shown / 2, picture - shown / 2);
}

function middleOf(points: Point[]): Point {
	const sum = points.reduce((total, { x, y }) => ({ x: total.x + x, y: total.y + y }), { x: 0, y: 0 });
	return { x: sum.x / points.length, y: sum.y / points.length };
}

function spreadOf([a, b]: Point[]): number {
	return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 1;
}

/** The view of the whole picture. */
export function whole(picture: Size): View {
	return { x: picture.width / 2, y: picture.height / 2, zoom: 1 };
}

/** How much larger than when it just fits a picture is when it fills the pane. */
export function fill(picture: Size, pane: Size): number {
	return Math.max(pane.width / picture.width, pane.height / picture.height) / scaleOf(1, picture, pane);
}

/** The part of the picture a view shows, in the pixels of the picture. */
export function shown(view: View, picture: Size, pane: Size): Area {
	const scale = scaleOf(view.zoom, picture, pane);
	const width = Math.min(picture.width, pane.width / scale);
	const height = Math.min(picture.height, pane.height / scale);
	return { x: view.x - width / 2, y: view.y - height / 2, width, height };
}

/** Where a view draws the picture in the pane. */
export function place(view: View, picture: Size, pane: Size): Placement {
	const scale = scaleOf(view.zoom, picture, pane);
	return { scale, left: pane.width / 2 - view.x * scale, top: pane.height / 2 - view.y * scale };
}

function hold(view: View, picture: Size, pane: Size, from: Point, to: Point, factor: number): View {
	const zoom = clamp(view.zoom * factor, 1, GREATEST_ZOOM);
	const [old, scale] = [scaleOf(view.zoom, picture, pane), scaleOf(zoom, picture, pane)];
	const held = { x: view.x + (from.x - pane.width / 2) / old, y: view.y + (from.y - pane.height / 2) / old };
	return {
		x: confine(held.x - (to.x - pane.width / 2) / scale, picture.width, pane.width / scale),
		y: confine(held.y - (to.y - pane.height / 2) / scale, picture.height, pane.height / scale),
		zoom
	};
}

/**
 * The view after one or two fingers moved over the pane, from `before` to `after`.
 * What was under the fingers stays there, as far as the picture reaches.
 */
export function move(view: View, picture: Size, pane: Size, before: Point[], after: Point[]): View {
	const factor = spreadOf(after) / Math.max(1, spreadOf(before));
	return hold(view, picture, pane, middleOf(before), middleOf(after), factor);
}

/** The view enlarged by a factor. What is at the point of the pane stays there, as far as the picture reaches. */
export function enlarge(view: View, picture: Size, pane: Size, at: Point, factor: number): View {
	return hold(view, picture, pane, at, at, factor);
}
