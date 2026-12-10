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
    olympiapark: {
		primary: COLOR_VARS.blue,
		secondary: COLOR_VARS.green
	},
	halbmarathon: {
		primary: COLOR_VARS.darkGreen,
		secondary: COLOR_VARS.orange
	},
	insights: {
		primary: COLOR_VARS.green,
		secondary: COLOR_VARS.orange
	},
	musik: {
		primary: COLOR_VARS.yellow,
		secondary: COLOR_VARS.yellow
	},
	kontakt: {
		primary: COLOR_VARS.orange,
		secondary: COLOR_VARS.orange
	}
};

/** The site's sub-pages, in navigation order: path segment and label. */
export const PAGES = [
	{ id: 'olympiapark', label: 'Training im Olympiapark' },
	{ id: 'halbmarathon', label: 'Halbmarathon' },
	{ id: 'insights', label: 'Erkenntnisse' },
	{ id: 'musik', label: 'Musik' },
	{ id: 'kontakt', label: 'Kontakt & Infos' }
];
