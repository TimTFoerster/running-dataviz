import { extent } from 'd3';
import olympiaparkMapUrl from '#lib/assets/maps/olympiapark.svg';
import olympiaparkMapInfo from '#lib/assets/maps/olympiapark.json';

export interface RunTrack {
	id: string;
	svg: string;
}

/**
 * Real-world meters per track unit. The route SVGs come from fit_to_svg.py: a 1.2 km radius
 * (2.4 km across) fitted into 1000 units minus 40 units padding on each side.
 */
export const METERS_PER_TRACK_UNIT = 2400 / (1000 - 2 * 40);

/** A rectangle in track units (the coordinate system of the route SVGs): x, y, width, height. */
export type ViewBox = [number, number, number, number];

/** A background map drawn in track units, so it lines up with the routes at any size or crop. */
export interface TrackMap {
	url: string;
	/** Area the map image covers, in track units. */
	extent: ViewBox;
}

/**
 * What the Olympiapark header shows, in track units: `'fit'` frames all routes, a ViewBox
 * crops to exactly that area. Routes and map both use it, so they always stay aligned.
 * The map covers -200 to 1200 on both axes (see scripts/build_map.py); the routes lie
 * roughly within 40 to 960.
 */
const OLYMPIAPARK_VIEW: ViewBox | 'fit' = 'fit';

/** All [x, y] points of an SVG route: the ends of its lines and the vertices of its polylines. */
function routePoints(svg: string): [number, number][] {
	const points: [number, number][] = [];
	const addPoint = (x: string | number | undefined, y: string | number | undefined) => {
		const point: [number, number] = [Number(x), Number(y)];
		if (x === undefined || y === undefined || !point.every(Number.isFinite)) {
			throw new Error('Invalid route coordinates in SVG');
		}
		points.push(point);
	};

	for (const [, attributes] of svg.matchAll(/<line\b([^>]*)\/?>/g)) {
		const coordinate = (name: string) =>
			attributes.match(new RegExp(`\\b${name}=["']([^"']+)["']`))?.[1];
		addPoint(coordinate('x1'), coordinate('y1'));
		addPoint(coordinate('x2'), coordinate('y2'));
	}

	for (const [, values] of svg.matchAll(/<polyline\b[^>]*\bpoints=["']([^"']+)["']/g)) {
		const coordinates = values.match(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g)?.map(Number) ?? [];
		if (coordinates.length === 0 || coordinates.length % 2 !== 0) {
			throw new Error('Invalid polyline coordinates in route SVG');
		}
		for (let index = 0; index < coordinates.length; index += 2) {
			addPoint(coordinates[index], coordinates[index + 1]);
		}
	}
	return points;
}

/** A viewBox fitting all routes, so they share one scale and line up when overlaid. */
function getContentViewBox(svgs: string[]): ViewBox {
	const points = svgs.flatMap(routePoints);
	const [minX, maxX] = extent(points, ([x]) => x);
	const [minY, maxY] = extent(points, ([, y]) => y);
	if (minX === undefined || maxX === undefined || minY === undefined || maxY === undefined) {
		throw new Error('No route geometry found in SVGs');
	}

	const padding = 8;
	return [minX - padding, minY - padding, maxX - minX + padding * 2, maxY - minY + padding * 2];
}

const setViewBox = (svg: string, viewBox: ViewBox) =>
	svg.replace(/viewBox=["'][^"']+["']/, `viewBox="${viewBox.join(' ')}"`);

const svgModules = import.meta.glob<string>('#lib/assets/runs/olypark/*.svg', {
	eager: true,
	query: '?raw',
	import: 'default'
});

const olympiaparkSvgEntries = Object.entries(svgModules).sort(([pathA], [pathB]) =>
	pathA.localeCompare(pathB)
);
const olympiaparkViewBox =
	OLYMPIAPARK_VIEW === 'fit'
		? getContentViewBox(olympiaparkSvgEntries.map(([, svg]) => svg))
		: OLYMPIAPARK_VIEW;

export const runTracks: RunTrack[] = olympiaparkSvgEntries.map(([path, svg]) => ({
	id: path.split('/').pop()?.replace('.svg', '') ?? '',
	svg: setViewBox(svg, olympiaparkViewBox)
}));

/** The Olympiapark map behind the routes (made by scripts/build_map.py). */
export const olympiaparkMap: TrackMap = {
	url: olympiaparkMapUrl,
	extent: olympiaparkMapInfo.viewBox as ViewBox
};

const halfMarathonSvgModules = import.meta.glob<string>(
	'#lib/assets/runs/halbmarathon_laps/*.svg',
	{
		eager: true,
		query: '?raw',
		import: 'default'
	}
);

const halfMarathonSvgEntries = Object.entries(halfMarathonSvgModules).sort(([pathA], [pathB]) =>
	pathA.localeCompare(pathB, undefined, { numeric: true })
);
const halfMarathonViewBox = getContentViewBox(halfMarathonSvgEntries.map(([, svg]) => svg));

/** All points of every `<polyline>` in an SVG. */
const polylinePoints = (svg: string) =>
	[...svg.matchAll(/<polyline\b[^>]*\bpoints=["']([^"']+)["']/g)].map(([, points]) =>
		points
			.trim()
			.split(/\s+/)
			.map((pair) => pair.split(',').map(Number))
	);

const polylineLength = (svg: string) =>
	polylinePoints(svg).reduce(
		(total, points) =>
			total +
			points
				.slice(1)
				.reduce(
					(sum, [x, y], index) => sum + Math.hypot(x - points[index][0], y - points[index][1]),
					0
				),
		0
	);

/**
 * Real-world meters per track unit of the half marathon laps: their projection differs from the
 * Olympiapark routes, so it's measured from the laps adding up to 21,097.5 m.
 */
export const HALF_MARATHON_METERS_PER_UNIT =
	21097.5 / halfMarathonSvgEntries.reduce((total, [, svg]) => total + polylineLength(svg), 0);

export const halfMarathonTracks: RunTrack[] = halfMarathonSvgEntries.map(([path, rawSvg]) => ({
	id: path.split('/').pop()?.replace('.svg', '') ?? '',
	svg: rawSvg
		.replace(/viewBox=["'][^"']+["']/, `viewBox="${halfMarathonViewBox.join(' ')}"`)
		.replace('<svg ', '<svg class="route-svg" ')
		.replaceAll('stroke="#111827"', 'stroke="currentColor"')
}));

/**
 * Area of the large Olympiapark map on the index page, in track units (x, y, width, height).
 * Change it to crop or widen the map: routes, map and annotations all follow.
 */
export const olympiaparkMapView: ViewBox = [255, 70, 660, 940];

/** Landmarks that can be labelled on the Olympiapark map, placed by hand in track units. */
const LANDMARKS = {
	dorf: { label: 'Olympisches Dorf', x: 623, y: 247 },
	tum: { label: 'TUM Campus', x: 480, y: 302 },
	halle: { label: 'Olympiahalle', x: 605, y: 507 },
	stadion: { label: 'Olympiastadion', x: 500, y: 581 },
	see: { label: 'Olympiasee', x: 620, y: 624 },
	seeAbkuerzung: { label: 'See-Abkürzung', x: 742, y: 585 },
	berg: { label: 'Olympiaberg', x: 644, y: 720 },
	tollwood: { label: 'Tollwood-Gelände', x: 555, y: 834 },
	tollwoodAbkuerzung: { label: 'Tollwood-Abkürzung', x: 560, y: 784 },
	// Projected from its GPS position (48.17694, 11.55611) like the routes.
	bmwWelt: { label: 'BMW Welt', x: 770, y: 417 }
} satisfies Record<string, { label: string; x: number; y: number }>;

type LandmarkId = keyof typeof LANDMARKS;
const pickLandmarks = (ids: LandmarkId[]) => ids.map((id) => LANDMARKS[id]);

/** Landmarks labelled on the map by default. */
export const olympiaparkLandmarks = pickLandmarks([
	'dorf',
	'tum',
	'halle',
	'stadion',
	'see',
	'berg',
	'tollwood',
	'bmwWelt'
]);

/** Landmarks labelled on the Olympiapark page's map (without the map underneath). */
export const olympiaparkPageLandmarks = pickLandmarks([
	'dorf',
	'tum',
	'halle',
	'see',
	'berg',
	'tollwood'
]);

/**
 * Runs featured next to the map, in this order. While one is hovered, the map labels only
 * its own landmarks instead of the default ones.
 */
const FEATURED_RUNS: { id: string; landmarks: LandmarkId[] }[] = [
	{ id: '404504262917', landmarks: ['see', 'seeAbkuerzung'] },
	{ id: '427755622415', landmarks: ['tum', 'stadion', 'halle', 'dorf', 'tollwood'] },
	{ id: '402452230867', landmarks: ['berg', 'see'] },
	{ id: '442655146466', landmarks: ['see', 'tollwood', 'tollwoodAbkuerzung'] },
	{ id: '420689972227', landmarks: ['see', 'tollwood', 'tum', 'dorf', 'halle', 'stadion', 'bmwWelt'] }
];

export const featuredRunIds = FEATURED_RUNS.map((run) => run.id);

/** The landmarks to label while `runId` is highlighted: a featured run's own, else the default. */
export function landmarksForRun(runId: string | null | undefined) {
	const featured = FEATURED_RUNS.find((run) => run.id === runId);
	return featured ? pickLandmarks(featured.landmarks) : olympiaparkLandmarks;
}
