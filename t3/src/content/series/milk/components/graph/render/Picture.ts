import type { Picture, PicturePage } from '../schema';
import { el, out } from './dom';

export const page = (file: string, { file: what, author, license, sources }: Picture): PicturePage => ({
	src: `/assets/milk/${file}.webp`,
	credit: `${what} · ${author} · ${license}`,
	author,
	license,
	source: 'links' in sources ? sources.links[0].url : '',
});
export const credit = (image: PicturePage) => {
	const said = el('p', 'milk-about-credit', 'Photo: ');
	said.append(out(image.author, image.source), `, ${image.license}`);
	return said;
};
