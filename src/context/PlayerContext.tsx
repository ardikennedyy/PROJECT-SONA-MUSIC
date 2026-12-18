import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUDIO_DEVICES,
  DEFAULT_COVER_URL,
  DEFAULT_SYNTH,
  EQ_PRESETS,
  INITIAL_LOADING_TRACK,
  LIKED_SONGS_PLAYLIST,
  USER_AVATAR,
} from '../data/mockData';
import {
  buildLivePlaylists,
  fetchChillFullFeed,
  fetchElectronicFullFeed,
  fetchGlobalHitsFeed,
  fetchIndonesiaHitsFeed,
  fetchKpopHitsFeed,
  fetchPopGlobalFeed,
} from '../utils/musicApi';
import { useAudioEngine } from '../hooks/useAudioEngine';
import {
  AmbientMixerState,
  AudioDevice,
  AudioEffectsState,
  EQPresetName,
  Playlist,
  RepeatMode,
  SleepTimerMode,
  Track,
} from '../types/music';
import { extractDominantColor } from '../utils/colorExtractor';
import { fetchSyncedLyricsForTrack } from '../utils/lyricsApi';
import {
  buildCleanLockScreenArtwork,
  cleanLockScreenMetadata,
  pushNativeAndroidMediaCapsule,
  syncLockScreenAudioAnchor,
} from '../utils/mediaSessionLockScreen';
import {
  deleteOfflineTrack,
  loadAllOfflineTracks,
  saveOfflineTrackBlob,
} from '../utils/offlineStorage';
import { supabase } from '../lib/supabase';

export interface AuthUserInfo {
  id: string;
  email: string;
  displayName: string;
}

export interface UserProfile {
  displayName: string;
  handle: string;
  bio: string;
  avatarUrl: string;
}

const DEFAULT_USER_PROFILE: UserProfile = {
  displayName: 'Ardi Pratama',
  handle: '@ardi.sona',
  bio: 'Pecinta musik harian di sona.',
  avatarUrl: USER_AVATAR,
};

export type CloudSyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

const STORAGE_KEY = 'sona_music_state_v1';
const PROFILE_STORAGE_KEY = 'sona_user_profile_v1';

function stripHeavyTrackFields(track: Track): Track {
  return {
    ...track,
    lyrics: [],
  };
}

function loadPersistedProfile(fallback?: Partial<UserProfile>): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        ...DEFAULT_USER_PROFILE,
        ...parsed,
      };
    }
  } catch {
    // Ignore parse errors
  }
  return {
    ...DEFAULT_USER_PROFILE,
    ...(fallback ?? {}),
  };
}

interface PersistedState {
  likedTrackIds?: string[];
  followedArtists?: string[];
  customPlaylists?: Playlist[];
  savedOnlineTracks?: Track[];
  playHistory?: string[];
  playCounts?: Record<string, number>;
  audioEffects?: AudioEffectsState;
  privateSession?: boolean;
  userProfile?: Partial<UserProfile>;
  lastPlayedTrack?: Track;
}

export interface LiveFeedsState {
  trendingFull: Track[];
  globalPop: Track[];
  indoHits: Track[];
  kpopHits: Track[];
  chillFull: Track[];
  electronicFull: Track[];
}

const LEGACY_DUMMY_ARTISTS = new Set([
  'Kairo & The Echoes',
  'Mira Solis',
  'Sora Takahashi',
  'Midnight Echo',
  'Solis',
  'Vexel',
]);

function isLegacyDummyTrackId(id: string): boolean {
  return /^track-\d+$/.test(id) || id.startsWith('itunes-');
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedState;
    return {
      ...parsed,
      likedTrackIds: parsed.likedTrackIds?.filter((id) => !isLegacyDummyTrackId(id)),
      savedOnlineTracks: parsed.savedOnlineTracks?.filter((t) => !isLegacyDummyTrackId(t.id)),
      playHistory: parsed.playHistory?.filter((id) => !isLegacyDummyTrackId(id)),
      followedArtists: parsed.followedArtists?.filter((a) => !LEGACY_DUMMY_ARTISTS.has(a)),
      playCounts: parsed.playCounts
        ? Object.fromEntries(
            Object.entries(parsed.playCounts).filter(([id]) => !isLegacyDummyTrackId(id))
          )
        : undefined,
    };
  } catch {
    return {};
  }
}

interface PlayerContextValue {
  currentTrack: Track;
  hasActiveTrack: boolean;
  sourceContext: string;
  isPlaying: boolean;
  duration: number;
  dominantColor: string;
  queue: Track[];
  likedTrackIds: string[];
  isShuffle: boolean;
  isSmartShuffle: boolean;
  repeatMode: RepeatMode;
  activeDevice: AudioDevice;
  audioEffects: AudioEffectsState;
  toastMessage: string | null;
  isNowPlayingOpen: boolean;
  isQueueOpen: boolean;
  isEffectsOpen: boolean;
  isDevicesOpen: boolean;
  isLyricsExpanded: boolean;
  isLyricsLoading: boolean;
  isLyricsSynced: boolean;
  isProfileOpen: boolean;
  isSoundscapesOpen: boolean;
  isLyricsCardOpen: boolean;
  isVibeTunerOpen: boolean;
  trackToSave: Track | null;
  optionsTrack: Track | null;
  privateSession: boolean;
  authUser: AuthUserInfo | null;
  userProfile: UserProfile;
  cloudSyncStatus: CloudSyncStatus;
  localTracks: Track[];
  offlineTracks: Track[];
  offlineTotalBytes: number;
  downloadingTrackIds: string[];
  savedOnlineTracks: Track[];
  liveCatalog: Track[];
  livePlaylists: Playlist[];
  liveFeeds: LiveFeedsState;
  isLoadingCatalog: boolean;
  customPlaylists: Playlist[];
  followedArtists: string[];
  playHistory: string[];
  playCounts: Record<string, number>;
  ambient: AmbientMixerState;
  sleepTimerMode: SleepTimerMode;
  sleepRemainingSeconds: number | null;

  setIsNowPlayingOpen: (open: boolean) => void;
  setIsQueueOpen: (open: boolean) => void;
  setIsEffectsOpen: (open: boolean) => void;
  setIsDevicesOpen: (open: boolean) => void;
  setIsLyricsExpanded: (open: boolean) => void;
  setIsProfileOpen: (open: boolean) => void;
  setIsSoundscapesOpen: (open: boolean) => void;
  setIsLyricsCardOpen: (open: boolean) => void;
  setIsVibeTunerOpen: (open: boolean) => void;
  openSaveToPlaylist: (track: Track) => void;
  closeSaveToPlaylist: () => void;
  openTrackOptions: (track: Track) => void;
  closeTrackOptions: () => void;
  playTrackNext: (track: Track) => void;
  setPrivateSession: (enabled: boolean) => void;
  importLocalFiles: (files: FileList) => Promise<void>;
  downloadTrackOffline: (track: Track) => Promise<void>;
  removeOfflineTrack: (trackId: string) => Promise<void>;
  isTrackDownloaded: (trackId: string) => boolean;
  createCustomPlaylist: (title: string, color: string) => Playlist | undefined;
  toggleTrackInPlaylist: (playlistId: string, track: Track) => void;
  renameCustomPlaylist: (playlistId: string, newTitle: string) => void;
  deleteCustomPlaylist: (playlistId: string) => void;
  resolveTrack: (id: string) => Track | undefined;
  resolvePlaylist: (id: string) => Playlist | undefined;
  toggleFollowArtist: (artistName: string) => void;
  isFollowingArtist: (artistName: string) => boolean;
  exportBackupData: () => void;
  importBackupData: (file: File) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error?: string }>;
  signOutAccount: () => Promise<void>;
  syncNowToCloud: () => Promise<void>;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  setAmbientLevel: (key: keyof AmbientMixerState, value: number) => void;
  resetAmbient: () => void;
  setSleepTimer: (mode: SleepTimerMode) => void;

  togglePlay: () => void;
  playTrack: (track: Track, contextName?: string, contextList?: Track[]) => void;
  playNext: () => void;
  playPrevious: () => void;
  seek: (seconds: number) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  toggleLike: (trackId: string, track?: Track) => void;
  isLiked: (trackId: string) => boolean;
  toggleShuffle: () => void;
  toggleSmartShuffle: () => void;
  cycleRepeatMode: () => void;
  setActiveDevice: (device: AudioDevice) => void;
  updateEqBand: (index: number, value: number) => void;
  applyEqPreset: (preset: EQPresetName) => void;
  setCrossfadeEnabled: (enabled: boolean) => void;
  setCrossfadeDuration: (seconds: number) => void;
  setGaplessPlayback: (enabled: boolean) => void;
  setAudioNormalization: (enabled: boolean) => void;
  showToast: (message: string) => void;
}

interface PlaybackTimeValue {
  currentTime: number;
  duration: number;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
const PlaybackTimeContext = createContext<PlaybackTimeValue>({ currentTime: 0, duration: 0 });

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersistedState(), []);

  const [currentTrack, setCurrentTrack] = useState<Track>(
    initial.lastPlayedTrack ?? INITIAL_LOADING_TRACK
  );
  const [hasActiveTrack, setHasActiveTrack] = useState<boolean>(
    Boolean(initial.lastPlayedTrack)
  );
  const [sourceContext, setSourceContext] = useState<string>(
    initial.lastPlayedTrack ? 'Terakhir diputar' : ''
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const currentTimeRef = useRef<number>(0);
  currentTimeRef.current = currentTime;
  const [dominantColor, setDominantColor] = useState<string>(
    initial.lastPlayedTrack?.dominantColor ?? '#9a3412'
  );

  const [liveFeeds, setLiveFeeds] = useState<LiveFeedsState>({
    trendingFull: [],
    globalPop: [],
    indoHits: [],
    kpopHits: [],
    chillFull: [],
    electronicFull: [],
  });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);

  const [queue, setQueue] = useState<Track[]>([]);
  const [history, setHistory] = useState<Track[]>([]);
  const [likedTrackIds, setLikedTrackIds] = useState<string[]>(
    initial.likedTrackIds ?? []
  );
  const [followedArtists, setFollowedArtists] = useState<string[]>(
    initial.followedArtists ?? []
  );
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(
    initial.customPlaylists ?? []
  );
  const [savedOnlineTracks, setSavedOnlineTracks] = useState<Track[]>(
    initial.savedOnlineTracks ?? []
  );
  const [trackToSave, setTrackToSave] = useState<Track | null>(null);
  const [optionsTrack, setOptionsTrack] = useState<Track | null>(null);
  const [playHistory, setPlayHistory] = useState<string[]>(
    initial.playHistory ?? []
  );
  const [playCounts, setPlayCounts] = useState<Record<string, number>>(
    initial.playCounts ?? {}
  );

  // Hydrate 100% live real-song catalog on startup
  useEffect(() => {
    let active = true;
    setIsLoadingCatalog(true);
    Promise.allSettled([
      fetchGlobalHitsFeed(),
      fetchPopGlobalFeed(),
      fetchIndonesiaHitsFeed(),
      fetchKpopHitsFeed(),
      fetchChillFullFeed(),
      fetchElectronicFullFeed(),
    ]).then(([trendingRes, popRes, indoRes, kpopRes, chillRes, elecRes]) => {
      if (!active) return;
      const nextFeeds: LiveFeedsState = {
        trendingFull: trendingRes.status === 'fulfilled' ? trendingRes.value : [],
        globalPop: popRes.status === 'fulfilled' ? popRes.value : [],
        indoHits: indoRes.status === 'fulfilled' ? indoRes.value : [],
        kpopHits: kpopRes.status === 'fulfilled' ? kpopRes.value : [],
        chillFull: chillRes.status === 'fulfilled' ? chillRes.value : [],
        electronicFull: elecRes.status === 'fulfilled' ? elecRes.value : [],
      };
      setLiveFeeds(nextFeeds);
      setIsLoadingCatalog(false);

      const firstPool =
        nextFeeds.indoHits.length > 0
          ? nextFeeds.indoHits
          : nextFeeds.globalPop.length > 0
            ? nextFeeds.globalPop
            : nextFeeds.trendingFull;

      if (firstPool.length > 0) {
        setQueue((prev) => (prev.length === 0 ? firstPool.slice(0, 8) : prev));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const liveCatalog = useMemo(() => {
    const all = [
      ...liveFeeds.trendingFull,
      ...liveFeeds.indoHits,
      ...liveFeeds.globalPop,
      ...liveFeeds.kpopHits,
      ...liveFeeds.chillFull,
      ...liveFeeds.electronicFull,
    ];
    const seen = new Set<string>();
    return all.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
  }, [liveFeeds]);

  const livePlaylists = useMemo(() => buildLivePlaylists(liveFeeds), [liveFeeds]);

  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [isSmartShuffle, setIsSmartShuffle] = useState<boolean>(true);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [activeDevice, setActiveDeviceState] = useState<AudioDevice>(AUDIO_DEVICES[0]);

  const [audioEffects, setAudioEffects] = useState<AudioEffectsState>(
    initial.audioEffects ?? {
      eqBands: [0, 0, 0, 0, 0],
      eqPreset: 'Flat',
      crossfadeEnabled: true,
      crossfadeDuration: 4,
      gaplessPlayback: true,
      audioNormalization: true,
    }
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isEffectsOpen, setIsEffectsOpen] = useState(false);
  const [isDevicesOpen, setIsDevicesOpen] = useState(false);
  const [isLyricsExpanded, setIsLyricsExpanded] = useState(false);
  const [isLyricsLoading, setIsLyricsLoading] = useState(false);
  const [isLyricsSynced, setIsLyricsSynced] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSoundscapesOpen, setIsSoundscapesOpen] = useState(false);
  const [isLyricsCardOpen, setIsLyricsCardOpen] = useState(false);
  const [isVibeTunerOpen, setIsVibeTunerOpen] = useState(false);
  const [privateSession, setPrivateSessionState] = useState(
    initial.privateSession ?? false
  );
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadPersistedProfile(initial.userProfile)
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('offline');
  const cloudHydratedRef = useRef(false);

  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [offlineTracks, setOfflineTracks] = useState<Track[]>([]);
  const [offlineTotalBytes, setOfflineTotalBytes] = useState<number>(0);
  const [downloadingTrackIds, setDownloadingTrackIds] = useState<string[]>([]);

  // Hydrate persistent offline downloaded songs & local MP3s from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadAllOfflineTracks().then((items) => {
      if (!active || items.length === 0) return;
      setOfflineTracks(items.map((i) => i.track));
      setOfflineTotalBytes(items.reduce((sum, i) => sum + i.sizeBytes, 0));
      setLocalTracks(items.filter((i) => i.track.id.startsWith('local-')).map((i) => i.track));
    });
    return () => {
      active = false;
    };
  }, []);
  const [ambient, setAmbient] = useState<AmbientMixerState>({
    rain: 0,
    vinyl: 0,
    wind: 0,
  });
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>('off');
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const setPrivateSession = useCallback(
    (enabled: boolean) => {
      setPrivateSessionState(enabled);
      showToast(enabled ? 'Private Session aktif — mendengarkan secara anonim' : 'Private Session dimatikan');
    },
    [showToast]
  );

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Auto-fetch real-time synced LRC lyrics (LRCLIB) whenever the active song changes
  useEffect(() => {
    if (!currentTrack?.id || currentTrack.id === 'sona-loading') return;
    const controller = new AbortController();
    setIsLyricsLoading(true);
    setIsLyricsSynced(false);

    fetchSyncedLyricsForTrack(currentTrack, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setIsLyricsSynced(res.isSynced);
        setIsLyricsLoading(false);
        if (res.lines.length > 0) {
          setCurrentTrack((prev) =>
            prev.id === currentTrack.id ? { ...prev, lyrics: res.lines } : prev
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setIsLyricsLoading(false);
      });

    return () => controller.abort();
  }, [currentTrack.id]);

  // Listen to Supabase Auth sessions & hydrate cloud music state
  const pushStateToCloud = useCallback(
    async (userId: string, displayName?: string) => {
      setCloudSyncStatus('syncing');
      const { error } = await supabase.from('user_music_state').upsert(
        {
          user_id: userId,
          display_name: displayName || userProfile.displayName || authUser?.displayName || 'sona Listener',
          liked_track_ids: likedTrackIds,
          followed_artists: followedArtists,
          custom_playlists: customPlaylists,
          saved_online_tracks: savedOnlineTracks.slice(0, 40).map(stripHeavyTrackFields),
          play_history: playHistory,
          play_counts: playCounts,
          audio_effects: audioEffects,
          private_session: privateSession,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      setCloudSyncStatus(error ? 'error' : 'synced');
    },
    [
      authUser?.displayName,
      userProfile.displayName,
      likedTrackIds,
      followedArtists,
      customPlaylists,
      savedOnlineTracks,
      playHistory,
      playCounts,
      audioEffects,
      privateSession,
    ]
  );

  const loadStateFromCloud = useCallback(async (userId: string) => {
    setCloudSyncStatus('syncing');
    const { data, error } = await supabase
      .from('user_music_state')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      setCloudSyncStatus('error');
      cloudHydratedRef.current = true;
      return;
    }

    if (data) {
      if (Array.isArray(data.liked_track_ids)) setLikedTrackIds(data.liked_track_ids);
      if (Array.isArray(data.followed_artists)) setFollowedArtists(data.followed_artists);
      if (Array.isArray(data.custom_playlists)) setCustomPlaylists(data.custom_playlists);
      if (Array.isArray(data.saved_online_tracks)) setSavedOnlineTracks(data.saved_online_tracks);
      if (Array.isArray(data.play_history)) setPlayHistory(data.play_history);
      if (data.play_counts && typeof data.play_counts === 'object') {
        setPlayCounts(data.play_counts);
      }
      if (data.audio_effects && Array.isArray(data.audio_effects.eqBands)) {
        setAudioEffects(data.audio_effects);
      }
      if (typeof data.private_session === 'boolean') {
        setPrivateSessionState(data.private_session);
      }
      setCloudSyncStatus('synced');
    } else {
      setCloudSyncStatus('synced');
    }
    cloudHydratedRef.current = true;
  }, []);

  useEffect(() => {
    let active = true;
    const hydrateUserFromSession = (u: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      const meta = u.user_metadata || {};
      const metaName = typeof meta.display_name === 'string' ? meta.display_name.trim() : '';
      const metaHandle = typeof meta.handle === 'string' ? meta.handle.trim() : '';
      const metaBio = typeof meta.bio === 'string' ? meta.bio.trim() : '';
      const metaAvatar = typeof meta.avatar_url === 'string' ? meta.avatar_url.trim() : '';

      const name = metaName || u.email?.split('@')[0] || 'sona Listener';
      setAuthUser({ id: u.id, email: u.email || '', displayName: name });

      if (metaName || metaHandle || metaBio || metaAvatar) {
        setUserProfile((prev) => {
          const merged: UserProfile = {
            displayName: metaName || prev.displayName,
            handle: metaHandle || prev.handle,
            bio: metaBio || prev.bio,
            avatarUrl: metaAvatar || prev.avatarUrl,
          };
          try {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // Ignore
          }
          return merged;
        });
      }
      loadStateFromCloud(u.id);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        hydrateUserFromSession(session.user);
      } else {
        setAuthUser(null);
        setCloudSyncStatus('offline');
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        hydrateUserFromSession(session.user);
      } else {
        cloudHydratedRef.current = false;
        setAuthUser(null);
        setCloudSyncStatus('offline');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadStateFromCloud]);

  // Debounced automatic Cloud Sync whenever user state changes while logged in
  useEffect(() => {
    if (!authUser || !cloudHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      pushStateToCloud(authUser.id, authUser.displayName);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [authUser, pushStateToCloud]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      showToast('Berhasil masuk • Cloud Sync aktif');
      return {};
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<{ error?: string }> => {
      const cleanName = displayName.trim() || userProfile.displayName || email.split('@')[0];
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: cleanName,
            handle: userProfile.handle,
            bio: userProfile.bio,
            avatar_url: userProfile.avatarUrl,
          },
        },
      });
      if (error) return { error: error.message };
      if (data.user && data.session) {
        await pushStateToCloud(data.user.id, cleanName);
        showToast('Akun dibuat & profil + data tersinkron ke Cloud!');
      } else {
        showToast('Akun dibuat! Cek email untuk konfirmasi.');
      }
      return {};
    },
    [pushStateToCloud, showToast, userProfile]
  );

  const signOutAccount = useCallback(async () => {
    await supabase.auth.signOut();
    showToast('Keluar dari akun Cloud');
  }, [showToast]);

  const syncNowToCloud = useCallback(async () => {
    if (!authUser) {
      showToast('Masuk akun terlebih dahulu untuk Cloud Sync');
      return;
    }
    await pushStateToCloud(authUser.id, authUser.displayName);
    showToast('Data berhasil disinkronkan ke Supabase Cloud!');
  }, [authUser, pushStateToCloud, showToast]);

  const updateUserProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      const next: UserProfile = {
        displayName:
          (updates.displayName ?? userProfile.displayName).trim() ||
          DEFAULT_USER_PROFILE.displayName,
        handle: (updates.handle ?? userProfile.handle).trim() || DEFAULT_USER_PROFILE.handle,
        bio: (updates.bio ?? userProfile.bio).trim(),
        avatarUrl: updates.avatarUrl ?? userProfile.avatarUrl,
      };
      if (!next.handle.startsWith('@')) {
        next.handle = `@${next.handle.replace(/^@+/, '')}`;
      }
      setUserProfile(next);

      // Immediately write profile to its own dedicated lightweight localStorage key
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }

      if (authUser) {
        setAuthUser((prev) => (prev ? { ...prev, displayName: next.displayName } : prev));
        try {
          await supabase.auth.updateUser({
            data: {
              display_name: next.displayName,
              handle: next.handle,
              bio: next.bio,
              avatar_url: next.avatarUrl,
            },
          });
          await pushStateToCloud(authUser.id, next.displayName);
          showToast('Profil tersimpan & tersinkron ke Supabase Cloud!');
          return;
        } catch {
          // Local update already succeeded
        }
      }
      showToast('Profil tersimpan di perangkat ini');
    },
    [authUser, pushStateToCloud, showToast, userProfile]
  );

  // Persist userProfile independently so it is never affected by track cache size
  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(userProfile));
    } catch {
      // Ignore quota errors
    }
  }, [userProfile]);

  // Persist state automatically to localStorage (strip heavy lyrics to prevent quota overflow)
  useEffect(() => {
    try {
      const payload: PersistedState = {
        likedTrackIds,
        followedArtists,
        customPlaylists,
        savedOnlineTracks: savedOnlineTracks.slice(0, 40).map(stripHeavyTrackFields),
        playHistory,
        playCounts,
        audioEffects,
        privateSession,
        userProfile,
        lastPlayedTrack:
          hasActiveTrack && currentTrack.id !== 'sona-loading'
            ? stripHeavyTrackFields(currentTrack)
            : undefined,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    likedTrackIds,
    followedArtists,
    customPlaylists,
    savedOnlineTracks,
    playHistory,
    playCounts,
    audioEffects,
    privateSession,
    userProfile,
    hasActiveTrack,
    currentTrack,
  ]);

  const registerOnlineTrack = useCallback((track: Track) => {
    if (!track.isOnline) return;
    setSavedOnlineTracks((prev) => {
      if (prev.some((t) => t.id === track.id)) return prev;
      return [track, ...prev].slice(0, 60);
    });
  }, []);

  const resolveTrack = useCallback(
    (id: string): Track | undefined => {
      return (
        offlineTracks.find((t) => t.id === id) ||
        liveCatalog.find((t) => t.id === id) ||
        savedOnlineTracks.find((t) => t.id === id) ||
        localTracks.find((t) => t.id === id)
      );
    },
    [offlineTracks, liveCatalog, localTracks, savedOnlineTracks]
  );

  const resolvePlaylist = useCallback(
    (id: string): Playlist | undefined => {
      if (id === 'liked-songs') return LIKED_SONGS_PLAYLIST;
      return (
        customPlaylists.find((p) => p.id === id) ||
        livePlaylists.find((p) => p.id === id)
      );
    },
    [customPlaylists, livePlaylists]
  );

  const openSaveToPlaylist = useCallback(
    (track: Track) => {
      registerOnlineTrack(track);
      setTrackToSave(track);
    },
    [registerOnlineTrack]
  );

  const closeSaveToPlaylist = useCallback(() => {
    setTrackToSave(null);
  }, []);

  const openTrackOptions = useCallback(
    (track: Track) => {
      registerOnlineTrack(track);
      setOptionsTrack(track);
    },
    [registerOnlineTrack]
  );

  const closeTrackOptions = useCallback(() => {
    setOptionsTrack(null);
  }, []);

  const playTrackNext = useCallback(
    (track: Track) => {
      registerOnlineTrack(track);
      setQueue((prev) => [track, ...prev.filter((t) => t.id !== track.id)]);
      showToast(`"${track.title}" akan diputar setelah ini`);
    },
    [registerOnlineTrack, showToast]
  );

  const recordTrackPlay = useCallback(
    (track: Track) => {
      registerOnlineTrack(track);
      if (privateSession) return;
      setPlayHistory((prev) => [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 30));
      setPlayCounts((prev) => ({
        ...prev,
        [track.id]: (prev[track.id] ?? 0) + 1,
      }));
    },
    [privateSession, registerOnlineTrack]
  );

  const createCustomPlaylist = useCallback(
    (title: string, color: string): Playlist | undefined => {
      const clean = title.trim();
      if (!clean) return undefined;
      const created: Playlist = {
        id: `custom-${Date.now()}`,
        title: clean,
        subtitle: 'Playlist • 0 tracks',
        description: 'Custom playlist saved in sona.',
        creator: 'Ardi Pratama',
        creatorAvatar: USER_AVATAR,
        saves: 'Saved locally',
        durationLabel: '0m',
        coverUrl: '',
        dominantColor: color,
        category: 'playlists',
        downloaded: false,
        trackIds: [],
      };
      setCustomPlaylists((prev) => [created, ...prev]);
      showToast(`Playlist "${clean}" created`);
      return created;
    },
    [showToast]
  );

  const toggleTrackInPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      registerOnlineTrack(track);
      setCustomPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const exists = pl.trackIds.includes(track.id);
          const nextIds = exists
            ? pl.trackIds.filter((id) => id !== track.id)
            : [track.id, ...pl.trackIds];
          showToast(
            exists
              ? `Removed "${track.title}" from ${pl.title}`
              : `Added "${track.title}" to ${pl.title}`
          );
          return {
            ...pl,
            trackIds: nextIds,
            subtitle: `Playlist • ${nextIds.length} ${nextIds.length === 1 ? 'track' : 'tracks'}`,
            durationLabel: `${Math.max(1, nextIds.length * 3)}m`,
          };
        })
      );
    },
    [registerOnlineTrack, showToast]
  );

  const renameCustomPlaylist = useCallback(
    (playlistId: string, newTitle: string) => {
      const clean = newTitle.trim();
      if (!clean) return;
      setCustomPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, title: clean } : pl))
      );
      showToast(`Renamed playlist to "${clean}"`);
    },
    [showToast]
  );

  const deleteCustomPlaylist = useCallback(
    (playlistId: string) => {
      setCustomPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const toggleFollowArtist = useCallback(
    (artistName: string) => {
      setFollowedArtists((prev) => {
        const exists = prev.includes(artistName);
        if (exists) {
          showToast(`Unsubscribed from ${artistName}`);
          return prev.filter((a) => a !== artistName);
        }
        showToast(`Subscribed to ${artistName}`);
        return [artistName, ...prev];
      });
    },
    [showToast]
  );

  const isFollowingArtist = useCallback(
    (artistName: string) => followedArtists.includes(artistName),
    [followedArtists]
  );

  const exportBackupData = useCallback(() => {
    try {
      const payload = {
        app: 'sona',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          likedTrackIds,
          followedArtists,
          customPlaylists,
          savedOnlineTracks,
          playHistory,
          playCounts,
          audioEffects,
          privateSession,
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `sona-backup-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup sona (.json) berhasil diunduh');
    } catch {
      showToast('Gagal mengekspor backup');
    }
  }, [
    likedTrackIds,
    followedArtists,
    customPlaylists,
    savedOnlineTracks,
    playHistory,
    playCounts,
    audioEffects,
    privateSession,
    showToast,
  ]);

  const importBackupData = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as { data?: PersistedState } & PersistedState;
        const d: PersistedState = parsed.data ?? parsed;

        if (Array.isArray(d.likedTrackIds)) setLikedTrackIds(d.likedTrackIds);
        if (Array.isArray(d.followedArtists)) setFollowedArtists(d.followedArtists);
        if (Array.isArray(d.customPlaylists)) setCustomPlaylists(d.customPlaylists);
        if (Array.isArray(d.savedOnlineTracks)) setSavedOnlineTracks(d.savedOnlineTracks);
        if (Array.isArray(d.playHistory)) setPlayHistory(d.playHistory);
        if (d.playCounts && typeof d.playCounts === 'object') setPlayCounts(d.playCounts);
        if (d.audioEffects && Array.isArray(d.audioEffects.eqBands)) {
          setAudioEffects(d.audioEffects);
        }
        if (typeof d.privateSession === 'boolean') setPrivateSessionState(d.privateSession);

        showToast('Data backup sona berhasil dipulihkan!');
      } catch {
        showToast('File backup tidak valid (.json)');
      }
    },
    [showToast]
  );

  // Dynamic dominant color extraction whenever active track changes
  useEffect(() => {
    let active = true;
    extractDominantColor(currentTrack.coverUrl, currentTrack.dominantColor).then((hex) => {
      if (active) setDominantColor(hex);
    });
    return () => {
      active = false;
    };
  }, [currentTrack.coverUrl, currentTrack.dominantColor]);

  // Sleep Timer countdown & smooth fade-out multiplier (last 10 seconds)
  useEffect(() => {
    if (sleepRemainingSeconds === null) return;
    if (sleepRemainingSeconds <= 0) {
      setIsPlaying(false);
      setAmbient({ rain: 0, vinyl: 0, wind: 0 });
      setSleepTimerMode('off');
      setSleepRemainingSeconds(null);
      showToast('Sleep Timer finished — playback paused');
      return;
    }
    const timer = window.setInterval(() => {
      setSleepRemainingSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepRemainingSeconds, showToast]);

  const sleepFadeMultiplier =
    sleepRemainingSeconds !== null && sleepRemainingSeconds <= 10
      ? Math.max(0.05, sleepRemainingSeconds / 10)
      : 1;

  const setSleepTimer = useCallback(
    (mode: SleepTimerMode) => {
      setSleepTimerMode(mode);
      if (mode === 'off') {
        setSleepRemainingSeconds(null);
        showToast('Sleep Timer off');
      } else if (mode === 'end-of-track') {
        setSleepRemainingSeconds(null);
        showToast('Sleep Timer: Pause at end of track');
      } else {
        const mins = Number(mode);
        setSleepRemainingSeconds(mins * 60);
        showToast(`Sleep Timer set for ${mins} minutes`);
      }
    },
    [showToast]
  );

  const setAmbientLevel = useCallback((key: keyof AmbientMixerState, value: number) => {
    setAmbient((prev) => ({ ...prev, [key]: Math.max(0, Math.min(1, value)) }));
  }, []);

  const resetAmbient = useCallback(() => {
    setAmbient({ rain: 0, vinyl: 0, wind: 0 });
    showToast('Ambient Soundscapes muted');
  }, [showToast]);

  const seekToRef = useRef<(s: number) => void>(() => {});
  const resetForTrackRef = useRef<() => void>(() => {});

  const handleTrackEnded = useCallback(() => {
    if (sleepTimerMode === 'end-of-track') {
      setIsPlaying(false);
      setAmbient({ rain: 0, vinyl: 0, wind: 0 });
      setSleepTimerMode('off');
      showToast('Sleep Timer: Paused at end of track');
      return;
    }
    if (repeatMode === 'one') {
      seekToRef.current(0);
      setIsPlaying(true);
      return;
    }
    if (queue.length > 0) {
      const [next, ...rest] = queue;
      setQueue(rest);
      setHistory((h) => [...h.slice(-19), currentTrack]);
      setCurrentTrack(next);
      recordTrackPlay(next);
      resetForTrackRef.current();
      setIsPlaying(true);
      return;
    }
    const pool = liveCatalog.length > 0 ? liveCatalog : savedOnlineTracks;
    if (pool.length === 0) {
      setIsPlaying(false);
      return;
    }
    const idx = pool.findIndex((t) => t.id === currentTrack.id);
    const safeIdx = idx >= 0 ? idx : 0;
    const nextIdx =
      isShuffle || isSmartShuffle
        ? (safeIdx + 1 + Math.floor(Math.random() * Math.max(1, pool.length - 1))) % pool.length
        : (safeIdx + 1) % pool.length;
    const nextTrack = pool[nextIdx];
    setHistory((h) => [...h.slice(-19), currentTrack]);
    setCurrentTrack(nextTrack);
    recordTrackPlay(nextTrack);
    resetForTrackRef.current();
    setIsPlaying(true);
  }, [
    sleepTimerMode,
    repeatMode,
    queue,
    currentTrack,
    isShuffle,
    isSmartShuffle,
    liveCatalog,
    savedOnlineTracks,
    recordTrackPlay,
    showToast,
  ]);

  const handleDurationChange = useCallback((realDur: number) => {
    if (realDur <= 0) return;
    setCurrentTrack((prev) =>
      Math.abs(prev.duration - realDur) >= 2 ? { ...prev, duration: realDur } : prev
    );
  }, []);

  const { seekTo, resetForTrack, resumeContext } = useAudioEngine({
    track: currentTrack,
    isPlaying,
    effects: audioEffects,
    ambient,
    sleepFadeMultiplier,
    onTimeUpdate: setCurrentTime,
    onDurationChange: handleDurationChange,
    onTrackEnded: handleTrackEnded,
  });

  seekToRef.current = seekTo;
  resetForTrackRef.current = resetForTrack;

  const importLocalFiles = useCallback(
    async (files: FileList) => {
      const fileArray = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a)$/i.test(f.name));
      if (fileArray.length === 0) {
        showToast('Please select valid audio files (.mp3, .wav, .flac)');
        return;
      }

      const LOCAL_PALETTES = ['#be123c', '#1d4ed8', '#0f766e', '#6d28d9', '#b45309'];

      const parsedTracks: Track[] = await Promise.all(
        fileArray.map(
          (file, idx) =>
            new Promise<Track>((resolve) => {
              const url = URL.createObjectURL(file);
              const probe = new Audio();
              probe.preload = 'metadata';

              const rawName = file.name.replace(/\.[^/.]+$/, '');
              const parts = rawName.split(' - ');
              const artist = parts.length > 1 ? parts[0].trim() : 'Local File';
              const title = parts.length > 1 ? parts.slice(1).join(' - ').trim() : rawName;

              const finish = (dur: number) => {
                resolve({
                  id: `local-${Date.now()}-${idx}`,
                  title,
                  artist,
                  album: 'On This Device',
                  duration: dur > 0 && Number.isFinite(dur) ? Math.round(dur) : 180,
                  coverUrl: DEFAULT_COVER_URL,
                  dominantColor: LOCAL_PALETTES[idx % LOCAL_PALETTES.length],
                  genre: 'Local Audio',
                  audioUrl: url,
                  isLocal: true,
                  lyrics: [
                    { time: 0, text: `Playing local audio: ${title}` },
                    { time: 10, text: 'Enjoy full 5-Band EQ & Ambient Mixer support.' },
                  ],
                  synth: DEFAULT_SYNTH,
                });
              };

              probe.onloadedmetadata = () => finish(probe.duration);
              probe.onerror = () => finish(180);
              probe.src = url;
            })
        )
      );

      // Persist imported local audio files permanently to IndexedDB for offline playback
      let addedBytes = 0;
      for (let i = 0; i < parsedTracks.length; i++) {
        try {
          await saveOfflineTrackBlob(parsedTracks[i], fileArray[i]);
          addedBytes += fileArray[i].size;
        } catch {
          // Non-fatal if IndexedDB quota exceeded
        }
      }

      setLocalTracks((prev) => [...parsedTracks, ...prev]);
      setOfflineTracks((prev) => [...parsedTracks, ...prev]);
      setOfflineTotalBytes((prev) => prev + addedBytes);
      resumeContext();
      setHasActiveTrack(true);
      setCurrentTrack(parsedTracks[0]);
      setSourceContext('Local Files');
      if (parsedTracks.length > 1) {
        setQueue((q) => [...parsedTracks.slice(1), ...q]);
      }
      resetForTrack();
      setIsPlaying(true);
      showToast(
        parsedTracks.length === 1
          ? `"${parsedTracks[0].title}" disimpan permanen untuk offline`
          : `${parsedTracks.length} lagu lokal disimpan permanen untuk offline`
      );
    },
    [resetForTrack, resumeContext, showToast]
  );

  const isTrackDownloaded = useCallback(
    (trackId: string) => offlineTracks.some((t) => t.id === trackId),
    [offlineTracks]
  );

  const downloadTrackOffline = useCallback(
    async (track: Track) => {
      if (offlineTracks.some((t) => t.id === track.id)) {
        showToast(`"${track.title}" sudah tersimpan offline`);
        return;
      }
      if (track.youtubeVideoId) {
        showToast(
          'Lagu YouTube hanya bisa diputar online (aturan YouTube). Gunakan Audius Full Songs atau Import MP3 untuk unduh offline!'
        );
        return;
      }
      if (!track.audioUrl) {
        showToast('Sumber audio tidak tersedia untuk diunduh');
        return;
      }
      if (downloadingTrackIds.includes(track.id)) return;

      setDownloadingTrackIds((prev) => [...prev, track.id]);
      showToast(`Mengunduh "${track.title}"...`);
      try {
        const res = await fetch(track.audioUrl);
        if (!res.ok) throw new Error('Download failed');
        const blob = await res.blob();
        await saveOfflineTrackBlob(track, blob);
        const objectUrl = URL.createObjectURL(blob);
        const offlineCopy: Track = {
          ...track,
          audioUrl: objectUrl,
          isLocal: true,
          isOnline: false,
          isFullStream: true,
        };
        setOfflineTracks((prev) => [offlineCopy, ...prev.filter((t) => t.id !== track.id)]);
        setOfflineTotalBytes((prev) => prev + blob.size);
        showToast(`"${track.title}" berhasil diunduh! Bisa diputar offline.`);
      } catch {
        showToast('Gagal mengunduh lagu. Pastikan koneksi stabil.');
      } finally {
        setDownloadingTrackIds((prev) => prev.filter((id) => id !== track.id));
      }
    },
    [offlineTracks, downloadingTrackIds, showToast]
  );

  const removeOfflineTrack = useCallback(
    async (trackId: string) => {
      await deleteOfflineTrack(trackId);
      setOfflineTracks((prev) => prev.filter((t) => t.id !== trackId));
      setLocalTracks((prev) => prev.filter((t) => t.id !== trackId));
      const refreshed = await loadAllOfflineTracks();
      setOfflineTotalBytes(refreshed.reduce((s, i) => s + i.sizeBytes, 0));
      showToast('Dihapus dari penyimpanan offline');
    },
    [showToast]
  );

  const togglePlay = useCallback(() => {
    resumeContext();
    setIsPlaying((prev) => !prev);
  }, [resumeContext]);

  const playTrack = useCallback(
    (track: Track, contextName?: string, contextList?: Track[]) => {
      resumeContext();
      setHasActiveTrack(true);
      setIsNowPlayingOpen(true);
      // Prefer local offline copy if downloaded so it plays with ZERO internet!
      const effectiveTrack = offlineTracks.find((t) => t.id === track.id) ?? track;
      recordTrackPlay(effectiveTrack);
      if (effectiveTrack.id === currentTrack.id) {
        setIsPlaying(true);
        return;
      }
      setHistory((h) => [...h.slice(-19), currentTrack]);
      setCurrentTrack(effectiveTrack);
      if (contextName) setSourceContext(contextName);
      if (contextList && contextList.length > 0) {
        const idx = contextList.findIndex((t) => t.id === track.id);
        const upcoming = idx >= 0 ? contextList.slice(idx + 1) : contextList.filter((t) => t.id !== track.id);
        if (upcoming.length > 0) setQueue(upcoming);
      }
      resetForTrack();
      setIsPlaying(true);
    },
    [currentTrack, offlineTracks, recordTrackPlay, resetForTrack, resumeContext]
  );

  const playNext = useCallback(() => {
    resumeContext();
    if (queue.length > 0) {
      const next = isShuffle
        ? queue[Math.floor(Math.random() * queue.length)]
        : queue[0];
      setQueue((prev) => prev.filter((t, i) => (isShuffle ? t.id !== next.id : i !== 0)));
      setHistory((h) => [...h.slice(-19), currentTrack]);
      setCurrentTrack(next);
      recordTrackPlay(next);
      resetForTrack();
      setIsPlaying(true);
      return;
    }

    const pool = liveCatalog.length > 0 ? liveCatalog : savedOnlineTracks;
    if (pool.length === 0) return;
    const idx = pool.findIndex((t) => t.id === currentTrack.id);
    const safeIdx = idx >= 0 ? idx : 0;
    const nextTrack =
      isShuffle || isSmartShuffle
        ? pool[(safeIdx + 1 + Math.floor(Math.random() * Math.max(1, pool.length - 1))) % pool.length]
        : pool[(safeIdx + 1) % pool.length];
    setHistory((h) => [...h.slice(-19), currentTrack]);
    setCurrentTrack(nextTrack);
    recordTrackPlay(nextTrack);
    resetForTrack();
    setIsPlaying(true);
  }, [queue, isShuffle, isSmartShuffle, currentTrack, liveCatalog, savedOnlineTracks, recordTrackPlay, resetForTrack, resumeContext]);

  const playPrevious = useCallback(() => {
    resumeContext();
    if (currentTime > 3) {
      seekTo(0);
      return;
    }
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setQueue((q) => [currentTrack, ...q]);
      setCurrentTrack(prev);
      resetForTrack();
      setIsPlaying(true);
      return;
    }
    const pool = liveCatalog.length > 0 ? liveCatalog : savedOnlineTracks;
    if (pool.length === 0) {
      seekTo(0);
      return;
    }
    const idx = pool.findIndex((t) => t.id === currentTrack.id);
    const prevTrack = pool[(idx - 1 + pool.length) % pool.length];
    setCurrentTrack(prevTrack);
    resetForTrack();
    setIsPlaying(true);
  }, [currentTime, history, currentTrack, liveCatalog, savedOnlineTracks, seekTo, resetForTrack, resumeContext]);

  const addToQueue = useCallback(
    (track: Track) => {
      registerOnlineTrack(track);
      setQueue((prev) => [...prev, track]);
      showToast(`Added "${track.title}" to Queue`);
    },
    [registerOnlineTrack, showToast]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const reorderQueue = useCallback((fromIndex: number, toIndex: number) => {
    setQueue((prev) => {
      if (toIndex < 0 || toIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
    showToast('Queue cleared');
  }, [showToast]);

  const toggleLike = useCallback(
    (trackId: string, track?: Track) => {
      if (track) registerOnlineTrack(track);
      setLikedTrackIds((prev) => {
        const exists = prev.includes(trackId);
        if (exists) {
          showToast('Removed from Favorites');
          return prev.filter((id) => id !== trackId);
        }
        showToast('Saved to Favorites');
        return [trackId, ...prev];
      });
    },
    [registerOnlineTrack, showToast]
  );

  const isLiked = useCallback(
    (trackId: string) => likedTrackIds.includes(trackId),
    [likedTrackIds]
  );

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => {
      const next = !prev;
      if (next) setIsSmartShuffle(false);
      showToast(next ? 'Shuffle On' : 'Shuffle Off');
      return next;
    });
  }, [showToast]);

  const toggleSmartShuffle = useCallback(() => {
    setIsSmartShuffle((prev) => {
      const next = !prev;
      if (next) setIsShuffle(false);
      showToast(next ? 'Aura Mix Active ✨' : 'Aura Mix Off');
      return next;
    });
  }, [showToast]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      showToast(
        next === 'off' ? 'Repeat Off' : next === 'all' ? 'Repeat Playlist' : 'Repeat Track'
      );
      return next;
    });
  }, [showToast]);

  const setActiveDevice = useCallback(
    (device: AudioDevice) => {
      setActiveDeviceState(device);
      showToast(`Connected to ${device.name}`);
    },
    [showToast]
  );

  const updateEqBand = useCallback((index: number, value: number) => {
    setAudioEffects((prev) => {
      const bands: [number, number, number, number, number] = [...prev.eqBands] as [
        number,
        number,
        number,
        number,
        number,
      ];
      bands[index] = value;
      return { ...prev, eqBands: bands, eqPreset: 'Custom' };
    });
  }, []);

  const applyEqPreset = useCallback((preset: EQPresetName) => {
    const presetBands = EQ_PRESETS[preset];
    if (!presetBands) return;
    setAudioEffects((prev) => ({
      ...prev,
      eqBands: [...presetBands] as [number, number, number, number, number],
      eqPreset: preset,
    }));
  }, []);

  const setCrossfadeEnabled = useCallback((enabled: boolean) => {
    setAudioEffects((prev) => ({ ...prev, crossfadeEnabled: enabled }));
  }, []);

  const setCrossfadeDuration = useCallback((seconds: number) => {
    setAudioEffects((prev) => ({ ...prev, crossfadeDuration: seconds }));
  }, []);

  const setGaplessPlayback = useCallback((enabled: boolean) => {
    setAudioEffects((prev) => ({ ...prev, gaplessPlayback: enabled }));
  }, []);

  const setAudioNormalization = useCallback((enabled: boolean) => {
    setAudioEffects((prev) => ({ ...prev, audioNormalization: enabled }));
  }, []);

  // Media Session API: Android / iOS Lock Screen & Notification Media Player Widget
  // 1. Keep silent audio anchor active during YouTube IFrame playback so Android always shows sona's lock-screen widget
  useEffect(() => {
    const shouldAnchor = Boolean(hasActiveTrack && isPlaying && currentTrack.youtubeVideoId);
    syncLockScreenAudioAnchor(shouldAnchor);
  }, [hasActiveTrack, isPlaying, currentTrack.youtubeVideoId]);

  // 2. Set clean square artwork + neat title/artist ONCE per track change (no flicker)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!hasActiveTrack || currentTrack.id === 'sona-loading') return;

    let cancelled = false;
    const { title, artist } = cleanLockScreenMetadata(currentTrack.title, currentTrack.artist);

    // Immediately set metadata with raw cover so lock screen updates in 0ms
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: currentTrack.album || 'sona Music',
        artwork: currentTrack.coverUrl
          ? [{ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [{ src: '/icon.svg', sizes: '512x512', type: 'image/svg+xml' }],
      });
    } catch {
      // Ignore unsupported environments
    }

    // Upgrade to clean 512x512 square-cropped artwork (zero YouTube black bars)
    buildCleanLockScreenArtwork(currentTrack.coverUrl).then((artwork) => {
      if (cancelled) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: currentTrack.album || 'sona Music',
          artwork,
        });
      } catch {
        // Ignore
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    hasActiveTrack,
    currentTrack.id,
    currentTrack.title,
    currentTrack.artist,
    currentTrack.album,
    currentTrack.coverUrl,
  ]);

  // 3. Smoothly sync Lock Screen play/pause state & live seekable progress bar (once per second)
  const roundedSecond = Math.floor(currentTime);
  useEffect(() => {
    if (!hasActiveTrack || currentTrack.id === 'sona-loading') return;

    // Push live state to Native Android APK MediaStyle Capsule / Dynamic Pill & Lock Screen
    pushNativeAndroidMediaCapsule(
      currentTrack.title,
      currentTrack.artist,
      currentTrack.coverUrl,
      currentTrack.duration,
      currentTime,
      isPlaying
    );

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      if (
        'setPositionState' in navigator.mediaSession &&
        currentTrack.duration > 0 &&
        Number.isFinite(currentTime)
      ) {
        navigator.mediaSession.setPositionState({
          duration: currentTrack.duration,
          playbackRate: 1,
          position: Math.min(currentTrack.duration, Math.max(0, currentTime)),
        });
      }
    } catch {
      // Ignore unsupported environments
    }
  }, [
    hasActiveTrack,
    currentTrack.id,
    currentTrack.title,
    currentTrack.artist,
    currentTrack.coverUrl,
    currentTrack.duration,
    isPlaying,
    roundedSecond,
  ]);

  // 4. Register full Lock Screen / Native Android Capsule / Bluetooth Headset controls
  useEffect(() => {
    // Native Android MediaStyle Capsule action receiver
    if (typeof window !== 'undefined') {
      window.__sonaNativeAction = (action: string, seekMs: number) => {
        if (action === 'play') {
          resumeContext();
          setIsPlaying(true);
        } else if (action === 'pause') {
          setIsPlaying(false);
        } else if (action === 'next') {
          playNext();
        } else if (action === 'prev') {
          playPrevious();
        } else if (action === 'seek' && seekMs >= 0) {
          seekTo(seekMs / 1000);
        }
      };
    }

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => {
        resumeContext();
        setIsPlaying(true);
      });
      ms.setActionHandler('pause', () => {
        setIsPlaying(false);
      });
      ms.setActionHandler('stop', () => {
        setIsPlaying(false);
        seekTo(0);
      });
      ms.setActionHandler('previoustrack', () => playPrevious());
      ms.setActionHandler('nexttrack', () => playNext());
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seekTo(details.seekTime);
      });
      ms.setActionHandler('seekbackward', (details) => {
        const offset = details.seekOffset || 10;
        seekTo(Math.max(0, currentTimeRef.current - offset));
      });
      ms.setActionHandler('seekforward', (details) => {
        const offset = details.seekOffset || 10;
        seekTo(Math.min(currentTrack.duration, currentTimeRef.current + offset));
      });
    } catch {
      // Ignore unsupported handlers
    }
  }, [resumeContext, playPrevious, playNext, seekTo, currentTrack.duration]);

  const timeValue = useMemo<PlaybackTimeValue>(
    () => ({
      currentTime,
      duration: currentTrack.duration,
    }),
    [currentTime, currentTrack.duration]
  );

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      hasActiveTrack,
      sourceContext,
      isPlaying,
      duration: currentTrack.duration,
      dominantColor,
      queue,
      likedTrackIds,
      isShuffle,
      isSmartShuffle,
      repeatMode,
      activeDevice,
      audioEffects,
      toastMessage,
      isNowPlayingOpen,
      isQueueOpen,
      isEffectsOpen,
      isDevicesOpen,
      isLyricsExpanded,
      isLyricsLoading,
      isLyricsSynced,
      isProfileOpen,
      isSoundscapesOpen,
      isLyricsCardOpen,
      isVibeTunerOpen,
      trackToSave,
      optionsTrack,
      privateSession,
      authUser,
      userProfile,
      cloudSyncStatus,
      localTracks,
      offlineTracks,
      offlineTotalBytes,
      downloadingTrackIds,
      savedOnlineTracks,
      liveCatalog,
      livePlaylists,
      liveFeeds,
      isLoadingCatalog,
      customPlaylists,
      followedArtists,
      playHistory,
      playCounts,
      ambient,
      sleepTimerMode,
      sleepRemainingSeconds,
      setIsNowPlayingOpen,
      setIsQueueOpen,
      setIsEffectsOpen,
      setIsDevicesOpen,
      setIsLyricsExpanded,
      setIsProfileOpen,
      setIsSoundscapesOpen,
      setIsLyricsCardOpen,
      setIsVibeTunerOpen,
      openSaveToPlaylist,
      closeSaveToPlaylist,
      openTrackOptions,
      closeTrackOptions,
      playTrackNext,
      setPrivateSession,
      importLocalFiles,
      downloadTrackOffline,
      removeOfflineTrack,
      isTrackDownloaded,
      createCustomPlaylist,
      toggleTrackInPlaylist,
      renameCustomPlaylist,
      deleteCustomPlaylist,
      resolveTrack,
      resolvePlaylist,
      toggleFollowArtist,
      isFollowingArtist,
      exportBackupData,
      importBackupData,
      signInWithEmail,
      signUpWithEmail,
      signOutAccount,
      syncNowToCloud,
      updateUserProfile,
      setAmbientLevel,
      resetAmbient,
      setSleepTimer,
      togglePlay,
      playTrack,
      playNext,
      playPrevious,
      seek: seekTo,
      addToQueue,
      removeFromQueue,
      reorderQueue,
      clearQueue,
      toggleLike,
      isLiked,
      toggleShuffle,
      toggleSmartShuffle,
      cycleRepeatMode,
      setActiveDevice,
      updateEqBand,
      applyEqPreset,
      setCrossfadeEnabled,
      setCrossfadeDuration,
      setGaplessPlayback,
      setAudioNormalization,
      showToast,
    }),
    [
      currentTrack,
      hasActiveTrack,
      sourceContext,
      isPlaying,
      dominantColor,
      queue,
      likedTrackIds,
      isShuffle,
      isSmartShuffle,
      repeatMode,
      activeDevice,
      audioEffects,
      toastMessage,
      isNowPlayingOpen,
      isQueueOpen,
      isEffectsOpen,
      isDevicesOpen,
      isLyricsExpanded,
      isLyricsLoading,
      isLyricsSynced,
      isProfileOpen,
      isSoundscapesOpen,
      isLyricsCardOpen,
      isVibeTunerOpen,
      trackToSave,
      optionsTrack,
      privateSession,
      authUser,
      userProfile,
      cloudSyncStatus,
      localTracks,
      offlineTracks,
      offlineTotalBytes,
      downloadingTrackIds,
      savedOnlineTracks,
      liveCatalog,
      livePlaylists,
      liveFeeds,
      isLoadingCatalog,
      customPlaylists,
      followedArtists,
      playHistory,
      playCounts,
      ambient,
      sleepTimerMode,
      sleepRemainingSeconds,
      openSaveToPlaylist,
      closeSaveToPlaylist,
      openTrackOptions,
      closeTrackOptions,
      playTrackNext,
      setPrivateSession,
      importLocalFiles,
      downloadTrackOffline,
      removeOfflineTrack,
      isTrackDownloaded,
      createCustomPlaylist,
      toggleTrackInPlaylist,
      renameCustomPlaylist,
      deleteCustomPlaylist,
      resolveTrack,
      resolvePlaylist,
      toggleFollowArtist,
      isFollowingArtist,
      exportBackupData,
      importBackupData,
      signInWithEmail,
      signUpWithEmail,
      signOutAccount,
      syncNowToCloud,
      updateUserProfile,
      setAmbientLevel,
      resetAmbient,
      setSleepTimer,
      togglePlay,
      playTrack,
      playNext,
      playPrevious,
      seekTo,
      addToQueue,
      removeFromQueue,
      reorderQueue,
      clearQueue,
      toggleLike,
      isLiked,
      toggleShuffle,
      toggleSmartShuffle,
      cycleRepeatMode,
      setActiveDevice,
      updateEqBand,
      applyEqPreset,
      setCrossfadeEnabled,
      setCrossfadeDuration,
      setGaplessPlayback,
      setAudioNormalization,
      showToast,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      <PlaybackTimeContext.Provider value={timeValue}>{children}</PlaybackTimeContext.Provider>
    </PlayerContext.Provider>
  );
};

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}

export function usePlaybackTime() {
  return useContext(PlaybackTimeContext);
}
