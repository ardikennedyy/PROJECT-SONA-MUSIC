import { LyricLine, Track } from '../types/music';

interface LrcLibItem {
  id: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

export interface FetchedLyricsResult {
  lines: LyricLine[];
  isSynced: boolean;
  found: boolean;
  matchedTitle?: string;
  matchedArtist?: string;
  sourceDuration?: number;
}

const lyricsCache = new Map<string, FetchedLyricsResult>();

const GENERIC_CHANNEL_PATTERNS = [
  /\bsony music\b/i,
  /\buniversal music\b/i,
  /\bwarner music\b/i,
  /\bmusica studio'?s?\b/i,
  /\btrinity optima\b/i,
  /\baquarius musikindo\b/i,
  /\bnagaswara\b/i,
  /\bhits records\b/i,
  /\b88rising\b/i,
  /\bhybe labels\b/i,
  /\bsmtown\b/i,
  /\bjyp entertainment\b/i,
  /\byg entertainment\b/i,
  /\bvevo\b/i,
  /\bofficial\b/i,
  /\byoutube music\b/i,
  /\blirik\b/i,
  /\blyrics?\b/i,
  /\bmusic\s*video\b/i,
  /\bchannel\b/i,
  /\btopic\b/i,
  /\brecords?\b/i,
  /\bentertainment\b/i,
];

function isGenericChannelName(name: string): boolean {
  const s = name.trim();
  if (!s) return true;
  return GENERIC_CHANNEL_PATTERNS.some((re) => re.test(s));
}

function cleanYouTubeNoise(raw: string): string {
  return raw
    // Remove bracketed tags like [Official Music Video], [Lirik], [HD]
    .replace(/\[[^\]]*\]/g, ' ')
    // Remove parenthetical video/audio/remaster/featuring noise
    .replace(
      /\((?:official|music|lyric|lyrics|lirik|audio|video|hd|4k|uhd|mv|m\/v|live|visualizer|visualiser|remaster(?:ed)?|acoustic|version|feat\.?|ft\.?|prod\.?|with\s+lyrics|color\s+coded)[^)]*\)/gi,
      ' '
    )
    // Remove trailing "Official Music Video" / "Official Audio" / "Lirik Lagu"
    .replace(
      /\b(?:official\s+(?:music\s+)?(?:video|audio|lyric\s+video|visualizer|mv|m\/v)|lyric\s+video|lirik\s+lagu|full\s+album|audio\s+only)\b/gi,
      ' '
    )
    // Remove featuring suffix outside parens
    .replace(/\b(?:feat\.?|ft\.?)\s+[^-–—|]+$/gi, ' ')
    // Remove stray emojis/symbols except apostrophes & hyphens
    .replace(/[🔥✨🎵🎶🎧❤️💔⭐★☆•·]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForMatch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str: string): string[] {
  return normalizeForMatch(str)
    .split(' ')
    .filter((w) => w.length > 1);
}

function tokenOverlapScore(a: string, b: string): number {
  const normA = normalizeForMatch(a);
  const normB = normalizeForMatch(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;
  if (normA.includes(normB) || normB.includes(normA)) return 0.85;

  const setA = new Set(tokenize(normA));
  const setB = new Set(tokenize(normB));
  if (setA.size === 0 || setB.size === 0) return 0;

  let matches = 0;
  setA.forEach((w) => {
    if (setB.has(w)) matches++;
  });
  const union = new Set([...setA, ...setB]).size;
  return union > 0 ? matches / union : 0;
}

interface ParsedQuery {
  trackName: string;
  artistName: string;
  altTrackName?: string;
  altArtistName?: string;
}

function extractTrackAndArtist(track: Track): ParsedQuery {
  const rawTitle = track.title.trim();
  const cleanedArtist = cleanYouTubeNoise(track.artist)
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim();

  // Case 1: Pipe format like "SAL PRIADI | ada titik titik di ujung doa"
  if (rawTitle.includes('|')) {
    const parts = rawTitle
      .split('|')
      .map((p) => cleanYouTubeNoise(p))
      .filter((p) => p.length > 1 && !/^(?:lirik|lyrics?|official|mv|hd|4k)$/i.test(p));

    if (parts.length >= 2) {
      // Usually either "Artist | Song" or "Song | Artist"
      const p0 = parts[0];
      const p1 = parts[1];
      const artistNorm = normalizeForMatch(cleanedArtist);
      if (artistNorm && normalizeForMatch(p0).includes(artistNorm)) {
        return { artistName: p0, trackName: p1, altArtistName: p1, altTrackName: p0 };
      }
      if (artistNorm && normalizeForMatch(p1).includes(artistNorm)) {
        return { artistName: p1, trackName: p0, altArtistName: p0, altTrackName: p1 };
      }
      return { artistName: p0, trackName: p1, altArtistName: p1, altTrackName: p0 };
    }
  }

  const cleanedTitle = cleanYouTubeNoise(rawTitle);

  // Case 2: Dash format "Artist - Song Title" (most common on YouTube)
  const dashSplit = cleanedTitle.split(/\s+[-–—]\s+/);
  if (dashSplit.length >= 2) {
    const left = dashSplit[0].trim();
    const right = dashSplit.slice(1).join(' - ').trim();
    const artistNorm = normalizeForMatch(cleanedArtist);

    // If the right side matches the known channel/artist name, then it's "Song - Artist"
    if (
      artistNorm &&
      !isGenericChannelName(cleanedArtist) &&
      tokenOverlapScore(right, cleanedArtist) > tokenOverlapScore(left, cleanedArtist)
    ) {
      return {
        trackName: left,
        artistName: right,
        altTrackName: right,
        altArtistName: left,
      };
    }

    return {
      artistName: left,
      trackName: right,
      altTrackName: left,
      altArtistName: right,
    };
  }

  return {
    trackName: cleanedTitle,
    artistName: isGenericChannelName(cleanedArtist) ? '' : cleanedArtist,
  };
}

/**
 * Parses standard & enhanced LRC format:
 * - Supports `[offset:±ms]` header tag
 * - Strips inline word timestamps `<01:23.45>`
 * - Filters out metadata/credit junk lines
 */
export function parseLrcLyrics(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const rawLines = lrc.split(/\r?\n/);

  let offsetSec = 0;
  for (const raw of rawLines) {
    const offsetMatch = raw.match(/\[offset:\s*([+-]?\d+)\s*\]/i);
    if (offsetMatch) {
      // Standard LRC: positive offset shifts lyrics earlier
      offsetSec = -parseInt(offsetMatch[1], 10) / 1000;
      break;
    }
  }

  for (const raw of rawLines) {
    // Skip LRC metadata tags like [ti:], [ar:], [al:], [by:], [length:], [re:], [ve:]
    if (/^\s*\[(?:ti|ar|al|au|lr|length|by|offset|re|tool|ve|#):/i.test(raw)) continue;

    const matches = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (matches.length === 0) continue;

    const text = raw
      .replace(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g, '')
      // Strip enhanced LRC inline word timestamps <00:12.34>
      .replace(/<\d{1,2}:\d{2}(?:[.:]\d{1,3})?>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!text) continue;
    // Filter common LRC uploader credit lines
    if (/^(?:synced\s+by|lyrics\s+by|lrc\s+by|www\.|https?:\/\/)/i.test(text)) continue;

    for (const m of matches) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracStr = m[3] || '0';
      const frac = parseInt(fracStr.padEnd(3, '0').slice(0, 3), 10) / 1000;
      const time = Math.max(0, Number((min * 60 + sec + frac + offsetSec).toFixed(3)));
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
    .filter((l) => l.length > 0 && !/^\[.*\]$/.test(l));
  if (rows.length === 0) return [];

  const safeDur = Math.max(30, durationSec || 180);
  const startOffset = Math.min(10, safeDur * 0.05);
  const usable = Math.max(15, safeDur * 0.86 - startOffset);
  const step = usable / rows.length;

  return rows.map((text, idx) => ({
    time: Number((startOffset + idx * step).toFixed(2)),
    text,
  }));
}

async function queryLrcLibExact(
  trackName: string,
  artistName: string,
  durationSec?: number,
  signal?: AbortSignal
): Promise<LrcLibItem | null> {
  if (!trackName || !artistName) return null;
  try {
    const params = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName,
    });
    if (durationSec && durationSec > 30 && durationSec !== 210) {
      params.set('duration', String(Math.round(durationSec)));
    }
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      signal,
      headers: { 'Lrclib-Client': 'sona-music v2.4 (https://sona.local)' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as LrcLibItem;
    if (data && (data.syncedLyrics || data.plainLyrics)) return data;
    return null;
  } catch {
    return null;
  }
}

async function queryLrcLibSearch(params: URLSearchParams, signal?: AbortSignal): Promise<LrcLibItem[]> {
  try {
    const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
      signal,
      headers: {
        'Lrclib-Client': 'sona-music v2.4 (https://sona.local)',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as LrcLibItem[]) : [];
  } catch {
    return [];
  }
}

function scoreCandidate(
  item: LrcLibItem,
  query: ParsedQuery,
  durationSec: number
): number {
  if (item.instrumental) return -100;
  const hasSynced = Boolean(item.syncedLyrics && item.syncedLyrics.trim().length > 20);
  const hasPlain = Boolean(item.plainLyrics && item.plainLyrics.trim().length > 20);
  if (!hasSynced && !hasPlain) return -100;

  const candTitle = item.trackName || '';
  const candArtist = item.artistName || '';

  // Primary & alternate title/artist match (handles swapped YouTube titles)
  const titleScorePrimary = tokenOverlapScore(candTitle, query.trackName);
  const artistScorePrimary = query.artistName
    ? tokenOverlapScore(candArtist, query.artistName)
    : 0.5;

  let bestTitleScore = titleScorePrimary;
  let bestArtistScore = artistScorePrimary;

  if (query.altTrackName) {
    const altTitleScore = tokenOverlapScore(candTitle, query.altTrackName);
    const altArtistScore = query.altArtistName
      ? tokenOverlapScore(candArtist, query.altArtistName)
      : 0.5;
    if (altTitleScore * 1.3 + altArtistScore > bestTitleScore * 1.3 + bestArtistScore) {
      bestTitleScore = altTitleScore;
      bestArtistScore = altArtistScore;
    }
  }

  // STRICT relevance guard: never return lyrics from a completely different song or artist!
  if (bestTitleScore < 0.65) return -100;
  if (query.artistName && bestArtistScore < 0.45) return -100;

  // Guard against wrong-language script mismatches (e.g. Japanese/Cyrillic/Arabic lyrics for Latin title)
  const queryIsLatin = /^[a-z0-9\s'’.,!?-]+$/i.test(query.trackName);
  const sampleLyrics = (item.syncedLyrics || item.plainLyrics || '').slice(0, 240);
  if (queryIsLatin && sampleLyrics.length > 30) {
    const nonLatinCount = (sampleLyrics.match(/[\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/g) || []).length;
    if (nonLatinCount / sampleLyrics.length > 0.35 && !/k-?pop|bts|blackpink|newjeans|aespa|ive|twice|seventeen|stray kids|jungkook|jennie|ros[eé]|lisa|yoasobi|ado|kenshi/i.test(`${query.trackName} ${query.artistName}`)) {
      return -100;
    }
  }

  let score = bestTitleScore * 110 + bestArtistScore * 80;

  // Strongly prefer real timestamped LRC lyrics
  if (hasSynced) score += 40;

  // Penalize sped-up / slowed / remix / karaoke unless requested
  const rawQueryLower = `${query.trackName} ${query.artistName}`.toLowerCase();
  const candLower = `${candTitle} ${item.albumName || ''}`.toLowerCase();
  const unwantedTags = ['sped up', 'slowed', 'nightcore', 'karaoke', 'instrumental', '8d audio'];
  for (const tag of unwantedTags) {
    if (candLower.includes(tag) && !rawQueryLower.includes(tag)) {
      score -= 45;
    }
  }

  // Duration closeness bonus (skip when duration is the YouTube search placeholder 210s)
  if (item.duration && durationSec > 30 && durationSec !== 210) {
    const diff = Math.abs(item.duration - durationSec);
    if (diff <= 3) score += 30;
    else if (diff <= 8) score += 20;
    else if (diff <= 18) score += 10;
    else if (diff > 60) score -= 25;
  }

  return score;
}

function pickBestCandidate(
  items: LrcLibItem[],
  query: ParsedQuery,
  durationSec: number
): LrcLibItem | null {
  if (items.length === 0) return null;

  const ranked = items
    .map((item) => ({ item, score: scoreCandidate(item, query, durationSec) }))
    .filter((entry) => entry.score >= 85)
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.item ?? null;
}

export async function fetchSyncedLyricsForTrack(
  track: Track,
  signal?: AbortSignal,
  realDuration?: number
): Promise<FetchedLyricsResult> {
  if (track.id === 'sona-loading') {
    return { lines: track.lyrics, isSynced: false, found: false };
  }

  const effectiveDuration = realDuration && realDuration > 30 ? realDuration : track.duration;
  const cached = lyricsCache.get(track.id);
  if (cached && cached.found) return cached;

  const query = extractTrackAndArtist(track);
  if (!query.trackName) {
    return { lines: track.lyrics, isSynced: false, found: false };
  }

  let best: LrcLibItem | null = null;

  // 1. Try exact LRCLIB /api/get first when we have both clean track & artist
  if (query.artistName && !signal?.aborted) {
    const exact = await queryLrcLibExact(
      query.trackName,
      query.artistName,
      effectiveDuration,
      signal
    );
    if (exact?.syncedLyrics) {
      best = exact;
    }
  }

  // 2. Search with track_name + artist_name
  if (!best && !signal?.aborted) {
    const allItems: LrcLibItem[] = [];

    const preciseParams = new URLSearchParams({ track_name: query.trackName });
    if (query.artistName) preciseParams.set('artist_name', query.artistName);
    const preciseRes = await queryLrcLibSearch(preciseParams, signal);
    allItems.push(...preciseRes);

    // 3. Broad query ("track artist") if no synced match yet
    if (
      !allItems.some((i) => Boolean(i.syncedLyrics)) &&
      !signal?.aborted
    ) {
      const broadQ = query.artistName
        ? `${query.trackName} ${query.artistName}`
        : query.trackName;
      const broadRes = await queryLrcLibSearch(new URLSearchParams({ q: broadQ }), signal);
      allItems.push(...broadRes);
    }

    // 4. Swapped title/artist fallback (for "Title - Artist" or "Artist | Title" YouTube uploads)
    if (
      !allItems.some((i) => Boolean(i.syncedLyrics)) &&
      query.altTrackName &&
      !signal?.aborted
    ) {
      const altQ = query.altArtistName
        ? `${query.altTrackName} ${query.altArtistName}`
        : query.altTrackName;
      const altRes = await queryLrcLibSearch(new URLSearchParams({ q: altQ }), signal);
      allItems.push(...altRes);
    }

    // Deduplicate by LRCLIB id (no blind title-only fallback that matches wrong artists!)
    const seen = new Set<number>();
    const uniqueItems = allItems.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

    best = pickBestCandidate(uniqueItems, query, effectiveDuration);
  }

  if (best?.syncedLyrics) {
    const parsed = parseLrcLyrics(best.syncedLyrics);
    if (parsed.length > 0) {
      const result: FetchedLyricsResult = {
        lines: parsed,
        isSynced: true,
        found: true,
        matchedTitle: best.trackName,
        matchedArtist: best.artistName,
        sourceDuration: best.duration,
      };
      lyricsCache.set(track.id, result);
      return result;
    }
  }

  if (best?.plainLyrics) {
    const timed = buildTimedPlainLyrics(best.plainLyrics, effectiveDuration);
    if (timed.length > 0) {
      const result: FetchedLyricsResult = {
        lines: timed,
        isSynced: false,
        found: true,
        matchedTitle: best.trackName,
        matchedArtist: best.artistName,
        sourceDuration: best.duration,
      };
      lyricsCache.set(track.id, result);
      return result;
    }
  }

  const notFound: FetchedLyricsResult = {
    lines: [
      { time: 0, text: 'Lirik akurat belum tersedia untuk lagu ini.' },
    ],
    isSynced: false,
    found: false,
  };
  lyricsCache.set(track.id, notFound);
  return notFound;
}
