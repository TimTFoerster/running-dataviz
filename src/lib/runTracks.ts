import { extent } from 'd3';

export interface RunTrack {
	id: string;
	svg: string;
}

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
function getContentViewBox(svgs: string[]): string {
	const points = svgs.flatMap(routePoints);
	const [minX, maxX] = extent(points, ([x]) => x);
	const [minY, maxY] = extent(points, ([, y]) => y);
	if (minX === undefined || maxX === undefined || minY === undefined || maxY === undefined) {
		throw new Error('No route geometry found in SVGs');
	}

	const padding = 8;
	return `${minX - padding} ${minY - padding} ${maxX - minX + padding * 2} ${maxY - minY + padding * 2}`;
}

const svgModules = import.meta.glob<string>('#lib/assets/runs/olypark/*.svg', {
	eager: true,
	query: '?raw',
	import: 'default'
});

const olympiaparkSvgEntries = Object.entries(svgModules).sort(([pathA], [pathB]) =>
	pathA.localeCompare(pathB)
);
const olympiaparkViewBox = getContentViewBox(olympiaparkSvgEntries.map(([, svg]) => svg));

export const runTracks: RunTrack[] = olympiaparkSvgEntries.map(([path, svg]) => ({
	id: path.split('/').pop()?.replace('.svg', '') ?? '',
	svg: svg.replace(/viewBox=["'][^"']+["']/, `viewBox="${olympiaparkViewBox}"`)
}));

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

export const halfMarathonTracks: RunTrack[] = halfMarathonSvgEntries.map(([path, rawSvg]) => ({
	id: path.split('/').pop()?.replace('.svg', '') ?? '',
	svg: rawSvg
		.replace(/viewBox=["'][^"']+["']/, `viewBox="${halfMarathonViewBox}"`)
		.replace('<svg ', '<svg class="route-svg" ')
		.replaceAll('stroke="#111827"', 'stroke="currentColor"')
}));
