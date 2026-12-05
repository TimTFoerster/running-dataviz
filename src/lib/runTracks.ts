export interface RunTrack {
	id: string;
	svg: string;
}

function getContentViewBox(svgs: string[]): string {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;

	function includePoint(x: string, y: string) {
		const pointX = Number(x);
		const pointY = Number(y);
		if (!Number.isFinite(pointX) || !Number.isFinite(pointY)) {
			throw new Error('Invalid route coordinates in SVG');
		}

		minX = Math.min(minX, pointX);
		minY = Math.min(minY, pointY);
		maxX = Math.max(maxX, pointX);
		maxY = Math.max(maxY, pointY);
	}

	for (const svg of svgs) {
		for (const [, attributes] of svg.matchAll(/<line\b([^>]*)\/?>/g)) {
			const coordinate = (name: string) =>
				attributes.match(new RegExp(`\\b${name}=["']([^"']+)["']`))?.[1];
			const x1 = coordinate('x1');
			const y1 = coordinate('y1');
			const x2 = coordinate('x2');
			const y2 = coordinate('y2');
			if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) {
				throw new Error('Missing line coordinates in route SVG');
			}
			includePoint(x1, y1);
			includePoint(x2, y2);
		}

		for (const [, points] of svg.matchAll(/<polyline\b[^>]*\bpoints=["']([^"']+)["']/g)) {
			const coordinates = points.match(/[-+]?(?:\d*\.?\d+)(?:[eE][-+]?\d+)?/g)?.map(Number) ?? [];
			if (coordinates.length === 0 || coordinates.length % 2 !== 0) {
				throw new Error('Invalid polyline coordinates in route SVG');
			}
			for (let index = 0; index < coordinates.length; index += 2) {
				includePoint(String(coordinates[index]), String(coordinates[index + 1]));
			}
		}
	}

	if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
		throw new Error('No route geometry found in SVGs');
	}

	const padding = 8;
	const x = minX - padding;
	const y = minY - padding;
	const width = maxX - minX + padding * 2;
	const height = maxY - minY + padding * 2;
	return `${x} ${y} ${width} ${height}`;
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
