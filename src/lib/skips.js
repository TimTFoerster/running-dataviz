/**
 * When a play counts as skipped. Shared by the app (runs_analysis.json) and the build-time
 * modules in vite/ (song_plays.json), so both agree.
 *
 * Spotify marks a play as skipped whenever it ended with "next" (or playback stopped), even
 * after minutes of listening. Here only plays that also ended within their first minute count.
 */
export const SKIP_MAX_SECONDS = 60;

/**
 * @param {boolean | null | undefined} spotifySkipped Spotify's own `skipped` flag.
 * @param {number | null | undefined} msPlayed How long the play lasted in total, in ms.
 */
export const isSkipped = (spotifySkipped, msPlayed) =>
	Boolean(spotifySkipped) && typeof msPlayed === 'number' && msPlayed < SKIP_MAX_SECONDS * 1000;
