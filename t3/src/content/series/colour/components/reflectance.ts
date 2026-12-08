const bump = (nm: number, centre: number, width: number) => Math.exp(-(((nm - centre) / width) ** 2));

const rayleigh = (nm: number) => 0.0088 * (nm / 1000) ** -4.05;

const under = (tau: number, floor: number) => {
	const sky = (0.5 * tau) / (1 + 0.5 * tau);
	const through = 1 - sky;
	return sky + (through * through * floor) / (1 - sky * floor);
};

const sea = (nm: number) => 0.02 + 0.035 / (1 + Math.exp((nm - 520) / 30));

const ocean = (nm: number) => under(rayleigh(nm), sea(nm));

export const OCEAN_BANDS = [
	{ nm: 602, label: 'O3', depth: 0.08, width: 50 },
	{ nm: 628, label: 'O2', depth: 0.12, width: 1.5 },
	{ nm: 688, label: 'O2', depth: 0.55, width: 2.2 },
	{ nm: 725, label: 'H2O', depth: 0.15, width: 8 },
	{ nm: 762, label: 'O2', depth: 0.8, width: 3.5 },
];

const gas = (nm: number) => OCEAN_BANDS.reduce((t, b) => t * (1 - b.depth * bump(nm, b.nm, b.width)), 1);

export const MATERIALS = {
	earth: (nm: number) => 0.14 + 0.22 * bump(nm, 430, 55) + 0.08 * bump(nm, 560, 60),
	blue: (nm: number) => 0.05 + 0.75 * bump(nm, 455, 40),
	ocean: (nm: number) => ocean(nm) * gas(nm),
	cadmium: (nm: number) => 0.05 + 0.7 / (1 + Math.exp(-(nm - 603) / 7)),
	mirror: (nm: number) => 0.86 + 0.06 * bump(nm, 530, 110) - 0.2 / (1 + Math.exp((nm - 395) / 10)),
};
