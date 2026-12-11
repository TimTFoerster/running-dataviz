export const COLOR_VARS = {
	blue: 'var(--blue)',
	violet: 'var(--violet)',
	green: 'var(--green)',
	darkGreen: 'var(--dark-green)',
	yellow: 'var(--yellow)',
	orange: 'var(--orange)',
	silver: 'var(--silver)',
	light: 'var(--light)',
	dark: 'var(--dark)'
};

export const BASE_COLORS = [
	COLOR_VARS.blue,
	COLOR_VARS.violet,
	COLOR_VARS.green,
	COLOR_VARS.darkGreen,
	COLOR_VARS.yellow,
	COLOR_VARS.orange
];

export const PAGE_COLORS = {
	index: {
		primary: COLOR_VARS.violet,
		secondary: COLOR_VARS.blue
	},
	training: {
		primary: COLOR_VARS.blue,
		secondary: COLOR_VARS.green
	},
	soundtrack: {
		primary: COLOR_VARS.darkGreen,
		secondary: COLOR_VARS.orange
	},
	wirkung: {
		primary: COLOR_VARS.green,
		secondary: COLOR_VARS.yellow
	},
	halbmarathon: {
		primary: COLOR_VARS.yellow,
		secondary: COLOR_VARS.violet
	},
	projekt: {
		primary: COLOR_VARS.orange,
		secondary: COLOR_VARS.blue
	}
};

/**
 * The chapters, in reading and navigation order: path segment, short label for the
 * navigation and the page's title.
 * @type {{ id: Exclude<keyof typeof PAGE_COLORS, 'index'>; label: string; title: string }[]}
 */
export const PAGES = [
	{ id: 'training', label: 'Training', title: 'Mein Training' },
	{ id: 'soundtrack', label: 'Soundtrack', title: 'Mein Soundtrack' },
	{ id: 'wirkung', label: 'Wirkung', title: 'Macht Musik mich schneller?' },
	{ id: 'halbmarathon', label: 'Halbmarathon', title: 'Der Halbmarathon' },
	{ id: 'projekt', label: 'Projekt', title: 'Über das Projekt' }
];
