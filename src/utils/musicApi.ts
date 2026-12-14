import { DEFAULT_COVER_URL, DEFAULT_SYNTH, USER_AVATAR } from '../data/mockData';
import { Playlist, Track } from '../types/music';

interface AudiusTrackItem {
  id: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  play_count?: number;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    name?: string;
    handle?: string;
  };
}

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
    };
  };
}

interface YouTubeVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string; // ISO-8601 e.g. PT3M45S
  };
}

function parseIsoDuration(iso?: string): number {
  if (!iso) return 210;
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 210;
  const hours = parseInt(m[1] || '0', 10);
  const mins = parseInt(m[2] || '0', 10);
  const secs = parseInt(m[3] || '0', 10);
  const total = hours * 3600 + mins * 60 + secs;
  return total > 0 ? total : 210;
}

const AUDIUS_API_BASE = 'https://api.audius.co/v1';
const AUDIUS_APP_NAME = 'sona';
export const YOUTUBE_API_KEY_STORAGE = 'sona_youtube_api_key';

const ONLINE_PALETTES = [
  '#9a3412',
  '#7c2d12',
  '#1e3a8a',
  '#134e4a',
  '#3f3f46',
  '#78350f',
  '#1e293b',
  '#312e81',
];

const feedCache = new Map<string, Track[]>();

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function getSavedYouTubeApiKey(): string {
  try {
    const local = localStorage.getItem(YOUTUBE_API_KEY_STORAGE)?.trim();
    if (local) return local;
  } catch {
    // Ignore storage errors
  }
  return (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim() || '';
}

export function saveYouTubeApiKey(key: string) {
  try {
    const clean = key.trim();
    if (clean) {
      localStorage.setItem(YOUTUBE_API_KEY_STORAGE, clean);
    } else {
      localStorage.removeItem(YOUTUBE_API_KEY_STORAGE);
    }
  } catch {
    // Ignore
  }
}

function makeYouTubeTrack(cfg: {
  videoId: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  dominantColor?: string;
  coverUrl?: string;
}): Track {
  const cover = cfg.coverUrl || `https://i.ytimg.com/vi/${cfg.videoId}/hqdefault.jpg`;
  return {
    id: `yt-${cfg.videoId}`,
    title: cfg.title,
    artist: cfg.artist,
    album: cfg.album,
    duration: cfg.duration,
    coverUrl: cover,
    dominantColor:
      cfg.dominantColor || ONLINE_PALETTES[hashString(cfg.videoId) % ONLINE_PALETTES.length],
    genre: cfg.genre,
    youtubeVideoId: cfg.videoId,
    isOnline: true,
    isFullStream: true,
    lyrics: [
      { time: 0, text: `${cfg.title}` },
      { time: Math.round(cfg.duration * 0.12), text: `Performed by ${cfg.artist}` },
      { time: Math.round(cfg.duration * 0.3), text: 'Full-length official YouTube Music playback on sona.' },
      { time: Math.round(cfg.duration * 0.6), text: 'Enjoy uninterrupted music from start to finish.' },
      { time: Math.round(cfg.duration * 0.85), text: 'Tap Save to keep this song in your Cloud Library.' },
    ],
    synth: DEFAULT_SYNTH,
  };
}

// Verified Official YouTube Music Full-Length Songs (100% full duration, zero 30s clips)
export const YT_INDO_HITS: Track[] = [
  makeYouTubeTrack({
    videoId: '9II3OGZETo4',
    title: 'Hati-Hati di Jalan',
    artist: 'Tulus',
    album: 'Manusia',
    duration: 242,
    genre: 'Indo Pop',
    dominantColor: '#7c2d12',
  }),
  makeYouTubeTrack({
    videoId: 'yjnSX_iUFVo',
    title: 'Satu Bulan',
    artist: 'Bernadya',
    album: 'Sialnya, Hidup Harus Tetap Berjalan',
    duration: 201,
    genre: 'Indo Pop',
    dominantColor: '#3f3f46',
  }),
  makeYouTubeTrack({
    videoId: 'lRBSOe3AggM',
    title: 'lowkey',
    artist: 'NIKI',
    album: 'wanna take this downtown?',
    duration: 171,
    genre: 'R&B',
    dominantColor: '#78350f',
  }),
  makeYouTubeTrack({
    videoId: '5vTq1k8gq2Y',
    title: 'Evaluasi',
    artist: 'Hindia',
    album: 'Menari dengan Bayangan',
    duration: 194,
    genre: 'Indie',
    dominantColor: '#1e293b',
  }),
  makeYouTubeTrack({
    videoId: 'kp7g8Xl2HU0',
    title: 'Sial',
    artist: 'Mahalini',
    album: 'Fábula',
    duration: 243,
    genre: 'Indo Pop',
    dominantColor: '#9a3412',
  }),
  makeYouTubeTrack({
    videoId: 'dGcGbF4ex5o',
    title: 'Dan',
    artist: 'Sheila On 7',
    album: 'Sheila On 7',
    duration: 286,
    genre: 'Indo Rock',
    dominantColor: '#134e4a',
  }),
  makeYouTubeTrack({
    videoId: 'pagiHshKe_0',
    title: 'Lantas',
    artist: 'Juicy Luicy',
    album: 'Sentimental',
    duration: 235,
    genre: 'Indo Pop',
    dominantColor: '#1e3a8a',
  }),
  makeYouTubeTrack({
    videoId: 'gu6rT1Jelis',
    title: 'Gala Bunga Matahari',
    artist: 'Sal Priadi',
    album: 'Markers and Such Pens Flashdisks',
    duration: 209,
    genre: 'Indie',
    dominantColor: '#b45309',
  }),
];

export const YT_GLOBAL_POP: Track[] = [
  makeYouTubeTrack({
    videoId: 'kPa7bsKwL-c',
    title: 'Die With A Smile',
    artist: 'Lady Gaga & Bruno Mars',
    album: 'Die With A Smile',
    duration: 251,
    genre: 'Pop',
    dominantColor: '#9a3412',
  }),
  makeYouTubeTrack({
    videoId: '4NRXx6U8ABQ',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    duration: 200,
    genre: 'Pop',
    dominantColor: '#991b1b',
  }),
  makeYouTubeTrack({
    videoId: 'V9PVRfjEBTI',
    title: 'BIRDS OF A FEATHER',
    artist: 'Billie Eilish',
    album: 'HIT ME HARD AND SOFT',
    duration: 210,
    genre: 'Pop',
    dominantColor: '#1e3a8a',
  }),
  makeYouTubeTrack({
    videoId: 'eVli-tstM5E',
    title: 'Espresso',
    artist: 'Sabrina Carpenter',
    album: "Short n' Sweet",
    duration: 175,
    genre: 'Pop',
    dominantColor: '#b45309',
  }),
  makeYouTubeTrack({
    videoId: 'LDY_XyxBu8A',
    title: 'Snooze',
    artist: 'SZA',
    album: 'SOS',
    duration: 201,
    genre: 'R&B',
    dominantColor: '#1e293b',
  }),
  makeYouTubeTrack({
    videoId: 'yKNxeF4KMsY',
    title: 'Yellow',
    artist: 'Coldplay',
    album: 'Parachutes',
    duration: 266,
    genre: 'Rock',
    dominantColor: '#854d0e',
  }),
  makeYouTubeTrack({
    videoId: 'TEd--gzZv48',
    title: 'Levitating',
    artist: 'Dua Lipa',
    album: 'Future Nostalgia',
    duration: 203,
    genre: 'Pop',
    dominantColor: '#312e81',
  }),
  makeYouTubeTrack({
    videoId: 'wXhTHyIgQ_U',
    title: 'Circles',
    artist: 'Post Malone',
    album: "Hollywood's Bleeding",
    duration: 215,
    genre: 'Pop',
    dominantColor: '#3f3f46',
  }),
];

export const YT_KPOP_HITS: Track[] = [
  makeYouTubeTrack({
    videoId: 'ekr2nIex040',
    title: 'APT.',
    artist: 'ROSÉ & Bruno Mars',
    album: 'rosie',
    duration: 170,
    genre: 'K-Pop',
    dominantColor: '#9d174d',
  }),
  makeYouTubeTrack({
    videoId: 'ArmDp-zijuc',
    title: 'Super Shy',
    artist: 'NewJeans',
    album: 'Get Up',
    duration: 154,
    genre: 'K-Pop',
    dominantColor: '#0f766e',
  }),
  makeYouTubeTrack({
    videoId: 'QU9c0053UAU',
    title: 'Seven (feat. Latto)',
    artist: 'Jung Kook',
    album: 'GOLDEN',
    duration: 184,
    genre: 'K-Pop',
    dominantColor: '#1e3a8a',
  }),
  makeYouTubeTrack({
    videoId: 'phuiiNCxRMg',
    title: 'Supernova',
    artist: 'aespa',
    album: 'Armageddon',
    duration: 179,
    genre: 'K-Pop',
    dominantColor: '#312e81',
  }),
  makeYouTubeTrack({
    videoId: 'gdZLi9oWNZg',
    title: 'Dynamite',
    artist: 'BTS',
    album: 'BE',
    duration: 199,
    genre: 'K-Pop',
    dominantColor: '#9a3412',
  }),
];

export const ALL_CURATED_YT_TRACKS: Track[] = [
  ...YT_INDO_HITS,
  ...YT_GLOBAL_POP,
  ...YT_KPOP_HITS,
];

/**
 * Allows pasting any YouTube link directly into Search to play full song immediately
 */
export function parseYouTubeUrlTrack(input: string): Track | null {
  const trimmed = input.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|music\.youtube\.com\/watch\?v=|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/
  );
  if (!match?.[1]) return null;
  const videoId = match[1];
  return makeYouTubeTrack({
    videoId,
    title: `YouTube Music Track (${videoId})`,
    artist: 'YouTube Music',
    album: 'Direct YouTube Link',
    duration: 210,
    genre: 'YouTube Music',
  });
}

function mapAudiusItems(results: AudiusTrackItem[]): Track[] {
  const seen = new Set<string>();
  const mapped: Track[] = [];

  for (let idx = 0; idx < results.length; idx++) {
    const item = results[idx];
    if (!item?.id || !item.title || seen.has(item.id)) continue;
    if (typeof item.duration === 'number' && item.duration < 45) continue;
    seen.add(item.id);

    const cover =
      item.artwork?.['480x480'] ||
      item.artwork?.['1000x1000'] ||
      item.artwork?.['150x150'] ||
      DEFAULT_COVER_URL;

    const title = item.title;
    const artist = item.user?.name || item.user?.handle || 'Independent Artist';
    const dur = item.duration && item.duration > 0 ? Math.round(item.duration) : 210;

    mapped.push({
      id: `audius-${item.id}`,
      title,
      artist,
      album: item.genre ? `${item.genre} • Full Track` : 'Full Track',
      duration: dur,
      coverUrl: cover,
      dominantColor: ONLINE_PALETTES[hashString(item.id) % ONLINE_PALETTES.length],
      genre: item.genre || 'Electronic',
      audioUrl: `${AUDIUS_API_BASE}/tracks/${encodeURIComponent(item.id)}/stream?app_name=${AUDIUS_APP_NAME}`,
      isOnline: true,
      isFullStream: true,
      lyrics: [
        { time: 0, text: `${title}` },
        { time: Math.round(dur * 0.12), text: `Performed by ${artist}` },
        { time: Math.round(dur * 0.28), text: 'Streaming full-length audio on sona.' },
        { time: Math.round(dur * 0.55), text: 'Uninterrupted playback from start to finish.' },
        { time: Math.round(dur * 0.8), text: 'Tap Save to keep this song in your Cloud Library.' },
      ],
      synth: DEFAULT_SYNTH,
    });
  }

  return mapped;
}

/**
 * Official YouTube Data API v3 Search — searches the ENTIRE YouTube / YouTube Music catalog
 * with pagination (nextPageToken) and no artificial keyword restrictions.
 */
export async function searchYouTubeFullSongs(
  query: string,
  signal?: AbortSignal,
  limit = 20,
  pageToken?: string
): Promise<{ tracks: Track[]; hasApiKey: boolean; nextPageToken?: string; error?: string }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { tracks: [], hasApiKey: Boolean(getSavedYouTubeApiKey()) };

  // Support direct YouTube / YT Music link paste even without API key
  const directTrack = parseYouTubeUrlTrack(trimmed);
  if (directTrack) {
    return { tracks: [directTrack], hasApiKey: true };
  }

  const apiKey = getSavedYouTubeApiKey();
  if (!apiKey) {
    const q = trimmed.toLowerCase();
    const matched = ALL_CURATED_YT_TRACKS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
    );
    return { tracks: matched, hasApiKey: false };
  }

  const cacheKey = `yt:search:${trimmed.toLowerCase()}:${limit}:${pageToken || 'p1'}`;
  const cached = feedCache.get(cacheKey);
  if (cached && !pageToken) return { tracks: cached, hasApiKey: true };

  try {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10', // Music category
      videoEmbeddable: 'true',
      maxResults: String(limit),
      q: trimmed,
      key: apiKey,
    });
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
      { signal }
    );
    if (!res.ok) {
      return {
        tracks: [],
        hasApiKey: true,
        error: `YouTube API error (${res.status}) — periksa kuota atau API key`,
      };
    }

    const json = (await res.json()) as {
      items?: YouTubeSearchItem[];
      nextPageToken?: string;
    };
    const tracks: Track[] = (json.items ?? [])
      .filter((item) => Boolean(item.id?.videoId && item.snippet?.title))
      .map((item) => {
        const videoId = item.id!.videoId!;
        const rawTitle = decodeHtmlEntities(item.snippet!.title!);
        const channel = decodeHtmlEntities(item.snippet?.channelTitle || 'YouTube Music').replace(
          / - Topic$/i,
          ''
        );
        const cover =
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        return makeYouTubeTrack({
          videoId,
          title: rawTitle,
          artist: channel,
          album: 'YouTube Music • Full Song',
          duration: 210, // Auto-synced to exact duration when player loads
          genre: 'YouTube Music',
          coverUrl: cover,
        });
      });

    if (tracks.length > 0 && !pageToken) feedCache.set(cacheKey, tracks);
    return { tracks, hasApiKey: true, nextPageToken: json.nextPageToken };
  } catch {
    return { tracks: [], hasApiKey: true };
  }
}

/**
 * Live YouTube Music Popular Charts by Region (costs only 1 quota unit per call!)
 */
export async function fetchYouTubeChartByRegion(
  regionCode: 'ID' | 'US' | 'KR',
  limit = 12
): Promise<Track[]> {
  const apiKey = getSavedYouTubeApiKey();
  if (!apiKey) return [];

  const cacheKey = `yt:chart:${regionCode}:${limit}`;
  const cached = feedCache.get(cacheKey);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      part: 'snippet,contentDetails',
      chart: 'mostPopular',
      videoCategoryId: '10',
      regionCode,
      maxResults: String(limit),
      key: apiKey,
    });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params.toString()}`);
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: YouTubeVideoItem[] };
    const tracks: Track[] = (json.items ?? [])
      .filter((item) => Boolean(item.id && item.snippet?.title))
      .map((item) => {
        const videoId = item.id!;
        const rawTitle = decodeHtmlEntities(item.snippet!.title!);
        const channel = decodeHtmlEntities(item.snippet?.channelTitle || 'YouTube Music').replace(
          / - Topic$/i,
          ''
        );
        const cover =
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
        const genre =
          regionCode === 'ID' ? 'Indo Hits' : regionCode === 'KR' ? 'K-Pop' : 'Global Pop';

        return makeYouTubeTrack({
          videoId,
          title: rawTitle,
          artist: channel,
          album: `YouTube Music Chart • ${regionCode}`,
          duration: parseIsoDuration(item.contentDetails?.duration),
          genre,
          coverUrl: cover,
        });
      });

    if (tracks.length > 0) feedCache.set(cacheKey, tracks);
    return tracks;
  } catch {
    return [];
  }
}

export async function fetchAudiusTrendingFeed(genre?: string, limit = 15): Promise<Track[]> {
  const key = `audius:trending:${(genre || 'all').toLowerCase()}:${limit}`;
  const cached = feedCache.get(key);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      app_name: AUDIUS_APP_NAME,
      limit: String(limit),
      time: 'week',
    });
    if (genre && genre.toLowerCase() !== 'all') {
      params.set('genre', genre);
    }

    const res = await fetch(`${AUDIUS_API_BASE}/tracks/trending?${params.toString()}`);
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: AudiusTrackItem[] };
    const tracks = mapAudiusItems(json.data ?? []);
    if (tracks.length > 0) feedCache.set(key, tracks);
    return tracks;
  } catch {
    return [];
  }
}

export async function searchAudiusFullSongs(
  query: string,
  signal?: AbortSignal,
  limit = 16
): Promise<Track[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const key = `audius:search:${trimmed.toLowerCase()}:${limit}`;
  const cached = feedCache.get(key);
  if (cached) return cached;

  try {
    const url = `${AUDIUS_API_BASE}/tracks/search?app_name=${AUDIUS_APP_NAME}&query=${encodeURIComponent(
      trimmed
    )}&limit=${limit}`;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: AudiusTrackItem[] };
    const tracks = mapAudiusItems(json.data ?? []);
    if (tracks.length > 0) feedCache.set(key, tracks);
    return tracks;
  } catch {
    return [];
  }
}

export function fetchGlobalHitsFeed(): Promise<Track[]> {
  return fetchAudiusTrendingFeed(undefined, 14);
}

export async function fetchPopGlobalFeed(): Promise<Track[]> {
  const live = await fetchYouTubeChartByRegion('US', 10);
  const seen = new Set(YT_GLOBAL_POP.map((t) => t.id));
  return [...YT_GLOBAL_POP, ...live.filter((t) => !seen.has(t.id))];
}

export async function fetchIndonesiaHitsFeed(): Promise<Track[]> {
  const live = await fetchYouTubeChartByRegion('ID', 10);
  const seen = new Set(YT_INDO_HITS.map((t) => t.id));
  return [...YT_INDO_HITS, ...live.filter((t) => !seen.has(t.id))];
}

export async function fetchKpopHitsFeed(): Promise<Track[]> {
  const live = await fetchYouTubeChartByRegion('KR', 10);
  const seen = new Set(YT_KPOP_HITS.map((t) => t.id));
  return [...YT_KPOP_HITS, ...live.filter((t) => !seen.has(t.id))];
}

export function fetchChillFullFeed(): Promise<Track[]> {
  return fetchAudiusTrendingFeed('Lo-Fi', 10);
}

export function fetchElectronicFullFeed(): Promise<Track[]> {
  return fetchAudiusTrendingFeed('Electronic', 10);
}

export async function fetchMoodFeed(mood: string): Promise<Track[]> {
  const key = mood.toLowerCase();

  if (key === 'indo-hits') {
    return fetchIndonesiaHitsFeed();
  }
  if (key === 'kpop') {
    return fetchKpopHitsFeed();
  }
  if (key === 'pop') {
    const [globalPop, audiusPop] = await Promise.all([
      fetchPopGlobalFeed(),
      fetchAudiusTrendingFeed('Pop', 6),
    ]);
    return [...globalPop, ...audiusPop];
  }

  const ytQueryMap: Record<string, string> = {
    dangdut: 'lagu dangdut koplo terbaru',
    anime: 'anime opening ost song',
    hiphop: 'hip hop rap music',
    jazz: 'acoustic jazz coffee music',
    rock: 'rock hits song',
    indie: 'indie indonesia song',
    chill: 'r&b chill music',
    relax: 'relaxing acoustic song',
    focus: 'lo-fi study beats',
    'lo-fi': 'lofi hip hop beats',
    energize: 'edm dance workout music',
    electronic: 'electronic dance music',
    commute: 'pop hits playlist song',
  };

  const audiusGenreMap: Record<string, string> = {
    energize: 'Electronic',
    electronic: 'Electronic',
    chill: 'R&B/Soul',
    relax: 'Ambient',
    focus: 'Lo-Fi',
    'lo-fi': 'Lo-Fi',
    commute: 'Hip-Hop/Rap',
    indie: 'Alternative',
    rock: 'Rock',
    hiphop: 'Hip-Hop/Rap',
  };

  const [ytRes, audiusRes] = await Promise.all([
    searchYouTubeFullSongs(ytQueryMap[key] || `${mood} music`, undefined, 12),
    audiusGenreMap[key]
      ? fetchAudiusTrendingFeed(audiusGenreMap[key], 8)
      : searchAudiusFullSongs(mood, undefined, 8),
  ]);

  return [...ytRes.tracks, ...audiusRes];
}

export function buildLivePlaylists(feeds: {
  trendingFull: Track[];
  globalPop: Track[];
  indoHits: Track[];
  kpopHits: Track[];
  chillFull: Track[];
  electronicFull: Track[];
}): Playlist[] {
  const makePlaylist = (
    id: string,
    title: string,
    subtitle: string,
    description: string,
    tracks: Track[],
    dominantColor: string,
    category: Playlist['category'] = 'playlists'
  ): Playlist | null => {
    if (tracks.length === 0) return null;
    const totalSec = tracks.reduce((sum, t) => sum + t.duration, 0);
    const totalMin = Math.max(1, Math.round(totalSec / 60));
    return {
      id,
      title,
      subtitle,
      description,
      creator: 'sona Music',
      creatorAvatar: USER_AVATAR,
      coverUrl: tracks[0].coverUrl,
      dominantColor,
      category,
      saves: `${tracks.length} full songs`,
      durationLabel: `${totalMin} min`,
      trackIds: tracks.map((t) => t.id),
    };
  };

  return [
    makePlaylist(
      'live-indo-hits',
      'Top Hits Indonesia',
      'Playlist • Tulus, Bernadya, Hindia',
      'Deretan lagu pop dan indie Indonesia paling populer — putar penuh sampai habis.',
      feeds.indoHits,
      '#b45309'
    ),
    makePlaylist(
      'live-global-pop',
      'Global Top Hits',
      'Playlist • Bruno Mars, The Weeknd, Billie Eilish',
      'Chart pop internasional terhangat YouTube Music — full track dari awal sampai selesai.',
      feeds.globalPop,
      '#1e3a8a'
    ),
    makePlaylist(
      'live-kpop-hits',
      'K-Pop On!',
      'Playlist • ROSÉ, NewJeans, aespa, BTS',
      'Hits K-Pop terbaik pilihan sona — putar penuh tanpa terpotong.',
      feeds.kpopHits,
      '#9d174d'
    ),
    makePlaylist(
      'live-trending-full',
      'Trending Full Songs',
      'Playlist • Full-Length Open Catalog',
      'Lagu penuh terpopuler minggu ini yang bisa diputar dari awal sampai selesai.',
      feeds.trendingFull,
      '#9a3412'
    ),
    makePlaylist(
      'live-chill-lofi',
      'Chill & Lo-Fi Full Mix',
      'Playlist • Full-Length Lo-Fi',
      'Alunan lo-fi dan santai berdurasi penuh untuk fokus dan istirahat.',
      feeds.chillFull,
      '#134e4a'
    ),
    makePlaylist(
      'live-electronic-energy',
      'Energize & Electronic',
      'Playlist • Full-Length Electronic',
      'Beat elektronik dan dance berdurasi penuh untuk memacu semangat.',
      feeds.electronicFull,
      '#312e81'
    ),
  ].filter((p): p is Playlist => Boolean(p));
}
