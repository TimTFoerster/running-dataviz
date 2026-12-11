import previewUrls from '#lib/assets/data/previews.json';

/** 30-second song previews from iTunes (scripts/build_previews.py), one at a time. */
const urls: Record<string, string> = previewUrls;

export const hasPreview = (trackId: string) => trackId in urls;

/** The song whose preview is loaded (playing or paused), and how far it got (0 to 1). */
export const preview = $state<{ trackId: string | null; playing: boolean; progress: number }>({
	trackId: null,
	playing: false,
	progress: 0
});

let audio: HTMLAudioElement | null = null;
let frame = 0;

/** Moves the progress bar every frame while playing (timeupdate only fires ~4× a second). */
function track() {
	cancelAnimationFrame(frame);
	const step = () => {
		if (!audio || !preview.playing) return;
		if (audio.duration) preview.progress = audio.currentTime / audio.duration;
		frame = requestAnimationFrame(step);
	};
	frame = requestAnimationFrame(step);
}

function getAudio() {
	if (audio) return audio;
	audio = new Audio();
	audio.preload = 'auto';
	audio.volume = 0.5;
	audio.addEventListener('ended', stopPreview);
	audio.addEventListener('pause', () => (preview.playing = false));
	audio.addEventListener('play', () => {
		preview.playing = true;
		track();
	});
	return audio;
}

/** Plays the song's preview, or pauses it if it's playing; another song's preview stops. */
export function togglePreview(trackId: string) {
	const url = urls[trackId];
	if (!url) return;
	const player = getAudio();
	if (preview.trackId === trackId) {
		if (preview.playing) player.pause();
		else player.play().catch(stopPreview);
		return;
	}
	player.src = url;
	preview.trackId = trackId;
	preview.progress = 0;
	player.play().catch(stopPreview);
}

export function stopPreview() {
	cancelAnimationFrame(frame);
	audio?.pause();
	preview.trackId = null;
	preview.playing = false;
	preview.progress = 0;
}
