import { LyricLine, Track } from '../types/music';

interface LrcLibItem {
  id: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

export interface FetchedLyricsResult {
  lines: LyricLine[];
  isSynced: boolean;
  found: boolean;
}

const lyricsCache = new Map<string, FetchedLyricsResult>();

function cleanYouTubeNoise(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\((?:official|music|lyric|lyrics|audio|video|hd|4k|mv|live|visualizer|feat\.|ft\.)[^)]*\)/gi, ' ')
    .replace(/\|.*$/g, ' ')
    .replace(/official\s+(music\s+)?(video|audio|lyric\s+video|mv)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTrackAndArtist(track: Track): { trackName: string; artistName: string } {
  const cleanedTitle = cleanYouTubeNoise(track.title);
  const cleanedArtist = cleanYouTubeNoise(track.artist)
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim();

  // Many YouTube search results have "Artist - Song Title" inside track.title
  const dashSplit = cleanedTitle.split(/\s+[-–—]\s+/);
  if (dashSplit.length >= 2) {
    return {
      artistName: dashSplit[0].trim(),
      trackName: dashSplit.slice(1).join(' - ').trim(),
    };
  }

  return {
    trackName: cleanedTitle,
    artistName: cleanedArtist,
  };
}

/**
 * Parses standard LRC format: "[01:23.45] Line of lyrics" -> LyricLine[]
 */
export function parseLrcLyrics(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const rawLines = lrc.split(/\r?\n/);

  for (const raw of rawLines) {
    const matches = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (matches.length === 0) continue;
    const text = raw.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, '').trim();
    if (!text) continue;

    for (const m of matches) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracStr = m[3] || '0';
      const frac = parseInt(fracStr.padEnd(3, '0').slice(0, 3), 10) / 1000;
      const time = min * 60 + sec + frac;
      lines.push({ time, text });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

/**
 * Fallback: evenly time plain lyrics across the track duration so it still scrolls
 */
function buildTimedPlainLyrics(plain: string, durationSec: number): LyricLine[] {
  const rows = plain
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (rows.length === 0) return [];

  const safeDur = Math.max(30, durationSec || 180);
  const startOffset = Math.min(8, safeDur * 0.04);
  const usable = Math.max(15, safeDur * 0.88 - startOffset);
  const step = usable / rows.length;

  return rows.map((text, idx) => ({
    time: Number((startOffset + idx * step).toFixed(2)),
    text,
  }));
}

async function queryLrcLib(params: URLSearchParams, signal?: AbortSignal): Promise<LrcLibItem[]> {
  try {
    const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
      signal,
      headers: {
        'Lrclib-Client': 'sona-music v1.0 (https://sona.local)',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as LrcLibItem[]) : [];
  } catch {
    return [];
  }
}

function pickBestCandidate(items: LrcLibItem[], durationSec: number): LrcLibItem | null {
  if (items.length === 0) return null;
  const withSynced = items.filter((i) => Boolean(i.syncedLyrics && i.syncedLyrics.trim()));
  const pool = withSynced.length > 0 ? withSynced : items.filter((i) => Boolean(i.plainLyrics));
  if (pool.length === 0) return null;

  return [...pool].sort((a, b) => {
    const diffA = a.duration ? Math.abs(a.duration - durationSec) : 999;
    const diffB = b.duration ? Math.abs(b.duration - durationSec) : 999;
    return diffA - diffB;
  })[0];
}

export async function fetchSyncedLyricsForTrack(
  track: Track,
  signal?: AbortSignal
): Promise<FetchedLyricsResult> {
  if (track.id === 'sona-loading') {
    return { lines: track.lyrics, isSynced: false, found: false };
  }

  const cached = lyricsCache.get(track.id);
  if (cached) return cached;

  const { trackName, artistName } = extractTrackAndArtist(track);
  if (!trackName) {
    return { lines: track.lyrics, isSynced: false, found: false };
  }

  // 1. Try precise track_name + artist_name search first
  const preciseParams = new URLSearchParams({ track_name: trackName });
  if (artistName && artistName.toLowerCase() !== 'youtube music') {
    preciseParams.set('artist_name', artistName);
  }
  let items = await queryLrcLib(preciseParams, signal);

  // 2. Fallback to broad query search (works great for YouTube titles)
  if (items.length === 0 && !signal?.aborted) {
    const broadQuery =
      artistName && artistName.toLowerCase() !== 'youtube music'
        ? `${trackName} ${artistName}`
        : trackName;
    items = await queryLrcLib(new URLSearchParams({ q: broadQuery }), signal);
  }

  // 3. Final fallback: trackName alone
  if (items.length === 0 && !signal?.aborted) {
    items = await queryLrcLib(new URLSearchParams({ q: trackName }), signal);
  }

  const best = pickBestCandidate(items, track.duration);
  if (best?.syncedLyrics) {
    const parsed = parseLrcLyrics(best.syncedLyrics);
    if (parsed.length > 0) {
      const result: FetchedLyricsResult = { lines: parsed, isSynced: true, found: true };
      lyricsCache.set(track.id, result);
      return result;
    }
  }

  if (best?.plainLyrics) {
    const timed = buildTimedPlainLyrics(best.plainLyrics, track.duration);
    if (timed.length > 0) {
      const result: FetchedLyricsResult = { lines: timed, isSynced: false, found: true };
      lyricsCache.set(track.id, result);
      return result;
    }
  }

  const notFound: FetchedLyricsResult = {
    lines: [
      { time: 0, text: track.title },
      { time: 4, text: track.artist },
      { time: 10, text: 'Lirik tersinkronisasi belum tersedia untuk lagu ini.' },
    ],
    isSynced: false,
    found: false,
  };
  lyricsCache.set(track.id, notFound);
  return notFound;
}
