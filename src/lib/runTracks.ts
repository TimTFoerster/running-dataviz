export interface RunTrack {
	id: string;
	svg: string;
}

const svgModules = import.meta.glob<string>('#lib/assets/runs/*.svg', {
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
