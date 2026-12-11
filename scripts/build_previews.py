"""
Looks up a 30-second preview for every song via the iTunes Search API (no key needed)
and writes src/lib/assets/data/previews.json: { track_id: preview_url }.

Spotify's Web API no longer returns preview URLs, so songs are matched by artist and
title instead. Songs without a confident match are left out (no play button for them).
Already resolved songs are kept, so a rerun only looks up the missing ones.

Usage:
    python3 scripts/build_previews.py           # only songs not in previews.json yet
    python3 scripts/build_previews.py --all     # look up every song again

The API allows about 20 requests a minute; at one every 5s a full run takes ~40 minutes.
"""

import json
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src/lib/assets/data"
OUT = DATA / "previews.json"
MISSES = Path(__file__).resolve().parent / "previews_misses.txt"
DELAY_S = 5
COUNTRIES = ["DE", "US"]


def normalize(text: str) -> str:
    """Lowercase ASCII without brackets, 'feat.' parts, remaster notes or punctuation."""
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    text = re.sub(r"\(.*?\)|\[.*?\]", " ", text)
    text = re.sub(r"\s-\s.*$", " ", text)  # "Song - Remastered 2011"
    text = re.sub(r"\b(feat|ft|featuring|with)\b.*$", " ", text)
    text = text.replace("&", " and ").replace("'", "")  # "can't" -> "cant", not "can t"
    return " ".join(re.sub(r"[^a-z0-9]+", " ", text).split())


def first_artist(artist: str) -> str:
    return re.split(r",|&| x | feat\.? | ft\.? ", artist, flags=re.I)[0].strip()


def collect_songs() -> dict[str, tuple[str, str]]:
    songs: dict[str, tuple[str, str]] = {}
    for play in json.loads((DATA / "song_plays.json").read_text()):
        songs.setdefault(play["track_id"], (play["track_name"], play["artist"]))
    for run in json.loads((DATA / "runs_analysis.json").read_text()):
        for play in run.get("songs_played", []):
            songs.setdefault(play["track_id"], (play["track_name"], play["artist"]))
    return songs


def fetch(endpoint: str, params: dict) -> list[dict]:
    query = urllib.parse.urlencode(params)
    # curl instead of urllib: python.org builds on macOS often lack SSL certificates.
    command = ["curl", "-sSf", "--max-time", "20", f"https://itunes.apple.com/{endpoint}?{query}"]
    for attempt in range(4):
        try:
            output = subprocess.run(command, capture_output=True, check=True, text=True).stdout
            return json.loads(output).get("results", [])
        except Exception as error:  # 403/429 when rate-limited
            wait = 60 * (attempt + 1)
            print(f"  ! {error}, waiting {wait}s", flush=True)
            time.sleep(wait)
    return []


def search(term: str, country: str) -> list[dict]:
    params = {"term": term, "media": "music", "entity": "song", "limit": 15, "country": country}
    return fetch("search", params)


artist_cache: dict[tuple[str, str], list[dict]] = {}


def artist_songs(artist: str, country: str) -> list[dict]:
    """Up to 200 songs of the artist. Search misses some songs that this lookup lists."""
    key = (normalize(artist), country)
    if key not in artist_cache:
        params = {"term": artist, "media": "music", "entity": "musicArtist", "limit": 5, "country": country}
        artists = fetch("search", params)
        time.sleep(DELAY_S)
        match = next((a for a in artists if normalize(a.get("artistName", "")) == key[0]), None)
        songs = []
        if match:
            params = {"id": match["artistId"], "entity": "song", "limit": 200, "country": country}
            songs = [r for r in fetch("lookup", params) if r.get("wrapperType") == "track"]
            time.sleep(DELAY_S)
        artist_cache[key] = songs
    return artist_cache[key]


def score(result: dict, title: str, artist: str) -> int:
    """2 = title and artist match, 0 = no match."""
    if not result.get("previewUrl"):
        return 0
    want_title, got_title = normalize(title), normalize(result.get("trackName", ""))
    want_artist = normalize(first_artist(artist))
    got_artist = normalize(result.get("artistName", ""))
    title_ok = want_title == got_title or (
        min(len(want_title), len(got_title)) >= 4
        and (want_title in got_title or got_title in want_title)
    )
    artist_ok = bool(want_artist) and (want_artist in got_artist or got_artist in want_artist)
    return 2 if title_ok and artist_ok else 0


def find_preview(title: str, artist: str) -> str | None:
    term = f"{first_artist(artist)} {normalize(title)}"
    for country in COUNTRIES:
        results = search(term, country)
        time.sleep(DELAY_S)
        match = next((r for r in results if score(r, title, artist) == 2), None)
        if match:
            return match["previewUrl"]
    for country in COUNTRIES:
        results = artist_songs(first_artist(artist), country)
        match = next((r for r in results if score(r, title, artist) == 2), None)
        if match:
            return match["previewUrl"]
    return None


def main() -> None:
    songs = collect_songs()
    previews: dict[str, str] = {}
    if OUT.exists() and "--all" not in sys.argv:
        previews = json.loads(OUT.read_text())
    todo = [track_id for track_id in songs if track_id not in previews]
    print(f"{len(songs)} songs, {len(todo)} to look up", flush=True)

    misses = []
    for index, track_id in enumerate(todo, 1):
        title, artist = songs[track_id]
        url = find_preview(title, artist)
        if url:
            previews[track_id] = url
        else:
            misses.append(f"{track_id}\t{artist}\t{title}")
        print(f"[{index}/{len(todo)}] {'ok ' if url else '-- '} {artist} – {title}", flush=True)
        if index % 20 == 0:
            OUT.write_text(json.dumps(previews, indent=1, sort_keys=True) + "\n")

    OUT.write_text(json.dumps(previews, indent=1, sort_keys=True) + "\n")
    MISSES.write_text("\n".join(misses) + ("\n" if misses else ""))
    print(f"done: {len(previews)}/{len(songs)} with preview, misses in {MISSES.name}")


if __name__ == "__main__":
    main()
