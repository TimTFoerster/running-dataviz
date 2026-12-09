/** Short names for subgenres, by their lowercase name. `null` means "same as the main genre". */
const SUBGENRE_ABBREVIATIONS: Record<string, string | null> = {
	'drum and bass': 'DnB',
	'electro house': 'House',
	'progressive house': 'Prog House',
	'big room house': 'Big Room',
	'melbourne bounce': 'Bounce',
	'melodic techno': 'Mel. Techno',
	'melodic dubstep': 'Mel. Dubstep',
	'uk garage': 'UK Garage',
	edm: 'EDM',
	ebm: 'EBM',
	'melodic death metal': 'Melodic Death',
	'melodic metalcore': 'Mel. Metalcore',
	'melodic hardcore': 'Mel. Hardcore',
	'avant-garde metal': 'Avantgarde',
	'rap/hip hop': 'Rap',
	hiphop: null,
	'rock indie grunge psychedelic brighton raygun music records': 'Indie'
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const capitalizeWords = (value: string) =>
	value.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());

/**
 * Short display name of a subgenre within its main genre, e.g. "Alternative" for
 * Rock / Alternative Rock, "DnB" for Electronic / Drum And Bass. The main genre is only
 * removed where it stands as a separate word, so "Metalcore" and "Post-Punk" stay.
 * Returns null if nothing is left (the subgenre is just the main genre).
 */
export function shortSubgenre(genre: string | null, subgenre: string | null): string | null {
	if (!subgenre) return null;
	const name = subgenre.trim().toLowerCase();
	if (name in SUBGENRE_ABBREVIATIONS) return SUBGENRE_ABBREVIATIONS[name];

	const withoutGenre = genre
		? name.replace(new RegExp(`(^|\\s)${escapeRegExp(genre.toLowerCase())}(?=\\s|$)`, 'g'), ' ')
		: name;
	const short = withoutGenre.replace(/\s+/g, ' ').trim();
	return short ? capitalizeWords(short) : null;
}
