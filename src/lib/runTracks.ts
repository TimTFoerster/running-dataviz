export interface RunTrack {
	id: string;
	svg: string;
}

const svgModules = import.meta.glob<string>('#lib/assets/runs/olypark/*.svg', {
	eager: true,
	query: '?raw',
	import: 'default'
});

export const runTracks: RunTrack[] = Object.entries(svgModules)
	.sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
	.map(([path, svg]) => ({
		id: path.split('/').pop()?.replace('.svg', '') ?? '',
		svg
	}));

const halfMarathonSvgModules = import.meta.glob<string>(
	'#lib/assets/runs/halbmarathon_laps/*.svg',
	{
		eager: true,
		query: '?raw',
		import: 'default'
	}
);

export const halfMarathonTracks: RunTrack[] = Object.entries(halfMarathonSvgModules)
	.sort(([pathA], [pathB]) => pathA.localeCompare(pathB, undefined, { numeric: true }))
	.map(([path, rawSvg]) => ({
		id: path.split('/').pop()?.replace('.svg', '') ?? '',
		svg: rawSvg
			.replace('<svg ', '<svg class="route-svg" ')
			.replaceAll('stroke="#111827"', 'stroke="currentColor"')
	}));
