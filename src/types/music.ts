export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface SynthRecipe {
  bpm: number;
  rootMidi: number; // e.g., 57 for A3
  scale: number[]; // semitone offsets
  chordProgression: number[][]; // arrays of semitone offsets from rootMidi
  waveform: OscillatorType;
  bassWaveform: OscillatorType;
  mood: 'synthwave' | 'lofi' | 'electronic' | 'ambient' | 'indie' | 'pop';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  dominantColor: string; // hex color fallback & target
  explicit?: boolean;
  genre: string;
  lyrics: LyricLine[];
  synth: SynthRecipe;
  audioUrl?: string; // Object URL for local files OR external HTTPS stream URL
  youtubeVideoId?: string; // Official YouTube Music video ID for full-length playback
  isLocal?: boolean;
  isOnline?: boolean;
  isFullStream?: boolean; // True for YouTube full tracks, Audius full-length streams & local audio
}

export interface AmbientMixerState {
  rain: number; // 0 to 1
  vinyl: number; // 0 to 1
  wind: number; // 0 to 1
}

export type SleepTimerMode = 'off' | '15' | '30' | '45' | '60' | 'end-of-track';

export interface Playlist {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  creator: string;
  creatorAvatar: string;
  saves: string;
  durationLabel: string;
  coverUrl: string;
  dominantColor: string;
  category: 'playlists' | 'albums' | 'artists' | 'podcasts';
  downloaded?: boolean;
  pinned?: boolean;
  isLikedSongs?: boolean;
  accentBarColor?: string;
  trackIds: string[];
}

export interface BrowseCategory {
  id: string;
  title: string;
  bgClass: string;
  textClass?: string;
  imageUrl: string;
  filterGenre: string;
}

export interface GenreReel {
  id: string;
  tag: string;
  imageUrl: string;
  filterGenre: string;
}

export interface AudioDevice {
  id: string;
  name: string;
  type: 'headphones' | 'speaker' | 'laptop' | 'phone';
  status: string;
}

export type EQPresetName = 'Flat' | 'Bass Booster' | 'Pop' | 'Acoustic' | 'Vocal Booster' | 'Custom';

export interface AudioEffectsState {
  eqBands: [number, number, number, number, number]; // dB (-12 to +12) for 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz
  eqPreset: EQPresetName;
  crossfadeEnabled: boolean;
  crossfadeDuration: number; // 0 to 12 seconds
  gaplessPlayback: boolean;
  audioNormalization: boolean;
}

export type ActiveTab = 'home' | 'search' | 'library';
export type RepeatMode = 'off' | 'all' | 'one';
