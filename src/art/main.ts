import { drawBall } from './ball';

const ICONS = {
	camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
	library: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01',
	text: 'M5 6V4.500h14V6M12 4.500V19.500M9 19.500h6',
	clear: 'M7.500 7.500L16.500 16.500M16.500 7.500L7.500 16.500',
	shoot: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'
};
const QUALITY = 0.9;

for (const [name, path] of Object.entries(ICONS)) {
	const link = document.createElement('a');
	link.download = `${name}.webp`;
	link.href = drawBall(path).toDataURL('image/webp', QUALITY);
	const picture = new Image();
	picture.src = link.href;
	picture.alt = name;
	link.append(picture);
	document.body.append(link);
}
