import { AudioDevice, Playlist, SynthRecipe, Track } from '../types/music';

export const USER_AVATAR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBYQnCSINAB9sigSuuZYlaeXyxaEIF3vbu6dBPm9eIw3irzw82X4B5I3ewA7V-0_i_uxhMPLP3Z6sMzCcZkKq0GH594xZE2IKn53Ity1VNh-JQrs94SgjcT07P6jkWp9g6oqW5M7d8x3BE5ISlVUHzP5cpfGteFDyWKOn6EG-mHw-TJI2_bMIP4XhchvPmgQhbXljDvDhVv2-8wN-usDp9b0pGYL5ODpMalSS_b06g';

export const DEFAULT_COVER_URL =
  'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=600&q=80';

export const DEFAULT_SYNTH: SynthRecipe = {
  bpm: 118,
  rootMidi: 57,
  scale: [0, 2, 3, 5, 7, 8, 10, 12],
  chordProgression: [
    [0, 3, 7, 10],
    [8, 12, 15, 19],
    [5, 8, 12, 15],
    [7, 10, 14, 17],
  ],
  waveform: 'triangle',
  bassWaveform: 'sine',
  mood: 'electronic',
};

// Temporary shell shown only for ~200-400ms while live real songs hydrate on startup
export const INITIAL_LOADING_TRACK: Track = {
  id: 'sona-loading',
  title: 'Loading live music...',
  artist: 'sona Live Catalog',
  album: 'Connecting',
  duration: 180,
  coverUrl: DEFAULT_COVER_URL,
  dominantColor: '#9a3412',
  genre: 'Pop',
  isOnline: true,
  lyrics: [{ time: 0, text: 'Connecting to live music catalog...' }],
  synth: DEFAULT_SYNTH,
};

export const LIKED_SONGS_PLAYLIST: Playlist = {
  id: 'liked-songs',
  title: 'Liked Songs',
  subtitle: 'Collection • Your favorites',
  description: 'All the songs you have liked across sona, synced to your Cloud Library.',
  creator: 'You',
  creatorAvatar: USER_AVATAR,
  coverUrl: DEFAULT_COVER_URL,
  dominantColor: '#c2410c',
  category: 'playlists',
  pinned: true,
  downloaded: true,
  isLikedSongs: true,
  saves: 'Personal',
  durationLabel: 'Synced',
  trackIds: [],
};

// No dummy tracks or dummy playlists
export const TRACKS: Track[] = [];
export const PLAYLISTS: Playlist[] = [LIKED_SONGS_PLAYLIST];

export const AUDIO_DEVICES: AudioDevice[] = [
  { id: 'dev-1', name: 'AirPods Pro', type: 'headphones', status: 'Active • Spatial Audio' },
  { id: 'dev-2', name: 'Living Room HomePod', type: 'speaker', status: 'AirPlay 2 • Lossless' },
  { id: 'dev-3', name: 'MacBook Pro', type: 'laptop', status: 'sona AirLink' },
  { id: 'dev-4', name: 'This Browser (sona Web)', type: 'phone', status: 'Web Audio Engine' },
];

export const EQ_PRESETS: Record<string, [number, number, number, number, number]> = {
  Flat: [0, 0, 0, 0, 0],
  'Bass Booster': [7, 4, 0, 1, 2],
  Pop: [-1, 3, 5, 3, -1],
  Acoustic: [3, 2, 1, 3, 4],
  'Vocal Booster': [-2, 1, 6, 4, 1],
};

export const EQ_FREQUENCIES = [
  { label: '60Hz', freq: 60 },
  { label: '230Hz', freq: 230 },
  { label: '910Hz', freq: 910 },
  { label: '3.6kHz', freq: 3600 },
  { label: '14kHz', freq: 14000 },
];
