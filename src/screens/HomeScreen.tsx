import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AudioLines,
  Bell,
  ChevronRight,
  Flame,
  Globe,
  Headphones,
  Heart,
  Loader2,
  Moon,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { LIKED_SONGS_PLAYLIST } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { fetchMoodFeed } from '../utils/musicApi';
import { Playlist, Track } from '../types/music';
import { SwipeableTrackRow } from '../components/SwipeableTrackRow';
import { EqualizerBars } from '../components/EqualizerBars';
import {
  AmbientOrbs,
  Pressable,
  Reveal,
  Skeleton,
  StaggerItem,
  StaggerRow,
} from '../components/Motion';

interface HomeScreenProps {
  onOpenPlaylist: (playlistId: string) => void;
  onOpenSearch?: () => void;
}

type MoodFilter = 'all' | 'indo-hits' | 'pop' | 'energize' | 'relax' | 'focus' | 'commute' | 'kpop';
type ChartTab = 'indo' | 'global' | 'kpop';

const MOOD_CHIPS: {
  id: MoodFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'indo-hits', label: 'Indo Hits', icon: Flame },
  { id: 'pop', label: 'Pop Global', icon: Globe },
  { id: 'energize', label: 'Energize', icon: Zap },
  { id: 'relax', label: 'Relax', icon: Moon },
  { id: 'focus', label: 'Focus', icon: Headphones },
  { id: 'kpop', label: 'K-Pop', icon: Sparkles },
];

const CHART_TABS: { id: ChartTab; label: string }[] = [
  { id: 'indo', label: 'Indonesia' },
  { id: 'global', label: 'Global' },
  { id: 'kpop', label: 'K-Pop' },
];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface ShelfHeaderProps {
  title: string;
  eyebrow?: string;
  onPlayAll?: () => void;
}

const ShelfHeader: React.FC<ShelfHeaderProps> = ({ title, eyebrow, onPlayAll }) => (
  <div className="flex items-end justify-between mb-3">
    <div>
      {eyebrow && (
        <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">{eyebrow}</p>
      )}
      <h2 className="text-[19px] font-extrabold text-white tracking-tight leading-tight">{title}</h2>
    </div>
    {onPlayAll && (
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        onClick={onPlayAll}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.08] hover:border-[#FF6B35]/50 hover:bg-[#FF6B35] text-[11.5px] font-bold text-white transition-colors"
      >
        <Play className="w-3 h-3 fill-current" />
        Putar semua
      </motion.button>
    )}
  </div>
);

interface TrackShelfProps {
  tracks: Track[];
  contextName: string;
  size?: 'md' | 'sm';
  showFullBadge?: boolean;
}

const TrackShelf: React.FC<TrackShelfProps> = ({ tracks, contextName, size = 'md', showFullBadge }) => {
  const { playTrack, currentTrack, isPlaying } = usePlayer();
  const box = size === 'md' ? 'w-36 h-36' : 'w-32 h-32';
  const width = size === 'md' ? 'w-36' : 'w-32';

  return (
    <StaggerRow className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
      {tracks.map((track) => {
        const isCurrent = currentTrack.id === track.id;
        return (
          <StaggerItem key={track.id} className="shrink-0">
            <Pressable
              onClick={() => playTrack(track, contextName, tracks)}
              className={`group ${width} text-left block`}
            >
              <div
                className={`relative ${box} rounded-2xl overflow-hidden bg-[#1C1C1E] border border-white/[0.06] shadow-lg mb-2 ${
                  isCurrent ? 'ring-2 ring-[#FF6B35]' : ''
                }`}
              >
                <img
                  src={track.coverUrl}
                  alt={track.title}
                  loading="lazy"
                  className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ${
                    track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                {showFullBadge && track.isFullStream && (
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-sm text-[#FF6B35] text-[9px] font-extrabold tracking-wide">
                    FULL
                  </span>
                )}
                {isCurrent && isPlaying ? (
                  <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                    <EqualizerBars isPlaying />
                  </span>
                ) : (
                  <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(255,107,53,0.45)] opacity-95 translate-y-0.5 group-hover:translate-y-0 group-hover:scale-105 transition-all duration-200">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                )}
              </div>
              <p
                className={`text-[13.5px] font-bold truncate ${
                  isCurrent ? 'text-[#FF6B35]' : 'text-white'
                }`}
              >
                {track.title}
              </p>
              <p className="text-[11.5px] text-[#A0A0A0] truncate mt-0.5">{track.artist}</p>
            </Pressable>
          </StaggerItem>
        );
      })}
    </StaggerRow>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenPlaylist, onOpenSearch }) => {
  const [activeMood, setActiveMood] = useState<MoodFilter>('all');
  const [activeChartTab, setActiveChartTab] = useState<ChartTab>('indo');
  const [moodTracks, setMoodTracks] = useState<Track[]>([]);
  const [loadingMood, setLoadingMood] = useState(false);
  const [picksSeed, setPicksSeed] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const didDragRef = useRef(false);

  const {
    currentTrack,
    hasActiveTrack,
    isPlaying,
    togglePlay,
    setIsNowPlayingOpen,
    showToast,
    setIsProfileOpen,
    setIsVibeTunerOpen,
    privateSession,
    dominantColor,
    playTrack,
    liveFeeds,
    livePlaylists,
    liveCatalog,
    isLoadingCatalog,
    playHistory,
    likedTrackIds,
    resolveTrack,
    userProfile,
  } = usePlayer();

  // Fetch real mood tracks when a Mood chip is selected
  useEffect(() => {
    if (activeMood === 'all') {
      setMoodTracks([]);
      setLoadingMood(false);
      return;
    }
    let mounted = true;
    setLoadingMood(true);
    fetchMoodFeed(activeMood)
      .then((tracks) => {
        if (mounted) {
          setMoodTracks(tracks);
          setLoadingMood(false);
        }
      })
      .catch(() => {
        if (mounted) setLoadingMood(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeMood]);

  // Interactive Quick Picks with live Shuffle-Refresh seed
  const quickPicks = useMemo(() => {
    const base =
      activeMood !== 'all' && moodTracks.length > 0
        ? moodTracks
        : [...liveFeeds.indoHits, ...liveFeeds.globalPop, ...liveFeeds.trendingFull];

    if (base.length === 0) return [];
    if (picksSeed === 0) return base.slice(0, 5);

    const shifted = [...base];
    const offset = (picksSeed * 3) % shifted.length;
    return [...shifted.slice(offset), ...shifted.slice(0, offset)].slice(0, 5);
  }, [activeMood, moodTracks, liveFeeds, picksSeed]);

  const activeChartTracks = useMemo(() => {
    if (activeChartTab === 'indo') return liveFeeds.indoHits.slice(0, 5);
    if (activeChartTab === 'global') return liveFeeds.globalPop.slice(0, 5);
    return liveFeeds.kpopHits.slice(0, 5);
  }, [activeChartTab, liveFeeds]);

  const speedDial = useMemo(() => [LIKED_SONGS_PLAYLIST, ...livePlaylists.slice(0, 5)], [livePlaylists]);
  const heroItems = useMemo<Playlist[]>(() => livePlaylists.slice(0, 4), [livePlaylists]);
  const safeHeroIndex = heroItems.length > 0 ? heroIndex % heroItems.length : 0;
  const heroPlaylist = heroItems[safeHeroIndex] ?? null;

  // Auto-advance the featured carousel
  useEffect(() => {
    if (heroItems.length < 2 || heroPaused) return;
    const id = window.setInterval(() => setHeroIndex((i) => (i + 1) % heroItems.length), 5500);
    return () => window.clearInterval(id);
  }, [heroItems.length, heroPaused]);

  const listenAgainTracks = useMemo(() => {
    const recent = playHistory.map((id) => resolveTrack(id)).filter((t): t is Track => Boolean(t));
    if (recent.length > 0) return recent.slice(0, 10);
    return liveFeeds.chillFull.slice(0, 8);
  }, [playHistory, resolveTrack, liveFeeds.chillFull]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 5) return 'Masih terjaga';
    if (h < 12) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
  }, []);

  const displayName = userProfile.displayName.split(' ')[0] || 'Ardi';

  const playHero = (e: React.MouseEvent, shuffle = false) => {
    e.stopPropagation();
    if (!heroPlaylist) return;
    const tracks = heroPlaylist.trackIds
      .map((id) => resolveTrack(id))
      .filter((t): t is Track => Boolean(t));
    if (tracks.length === 0) return;
    const list = shuffle ? [...tracks].sort(() => Math.random() - 0.5) : tracks;
    playTrack(list[0], heroPlaylist.title, list);
  };

  return (
    <div className="min-h-screen bg-[#08080b] pb-36 relative overflow-x-hidden">
      <AmbientOrbs color={dominantColor} />

      {/* Floating iOS Dock Top Navbar (Unified across Home, Explore & Library) */}
      <header className="sticky top-0 z-30 px-3 pt-3 pb-2 pointer-events-none">
        <div className="relative pointer-events-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-3 -bottom-2 h-8 rounded-full bg-[#FF6B35]/15 blur-2xl"
          />
          <div className="relative h-[56px] px-2.5 rounded-full bg-[#16161a]/75 backdrop-blur-2xl border border-white/[0.16] shadow-[0_10px_30px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-between">
            {/* Left: Profile Avatar + Brand Wordmark */}
            <div className="flex items-center gap-2.5 pl-0.5">
              <motion.button
                type="button"
                aria-label="Open profile and settings"
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsProfileOpen(true)}
                className="relative shrink-0 w-9 h-9 rounded-full ring-2 ring-white/20 hover:ring-[#FF6B35]/70 transition-all"
              >
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.displayName}
                  className="w-full h-full rounded-full object-cover"
                />
                {privateSession && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FF6B35] ring-2 ring-[#16161a]" />
                )}
              </motion.button>

              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#FF6B35] to-[#d94816] flex items-center justify-center shadow-[0_2px_10px_rgba(255,107,53,0.45)] shrink-0">
                  <AudioLines className="w-3.5 h-3.5 text-white" />
                </span>
                <span className="font-headline-sm text-[19px] font-extrabold tracking-tight text-white leading-none">
                  sona
                </span>
              </div>
            </div>

            {/* Right: Frosted iOS Action Pills */}
            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                aria-label="Vibe Tuner"
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsVibeTunerOpen(true)}
                className="h-9 px-3 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/40 text-[#FF8A5B] hover:bg-[#FF6B35] hover:text-white text-[12px] font-bold flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span>Vibe</span>
              </motion.button>
              <motion.button
                type="button"
                aria-label="Notifications"
                whileTap={{ scale: 0.9 }}
                onClick={() => showToast('Belum ada notifikasi baru')}
                className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white/85 hover:text-white hover:bg-white/[0.15] flex items-center justify-center transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                aria-label="Search"
                whileTap={{ scale: 0.9 }}
                onClick={() => onOpenSearch?.()}
                className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white/85 hover:text-white hover:bg-white/[0.15] flex items-center justify-center transition-colors shrink-0"
              >
                <Search className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Floating Frosted Category Chips */}
        <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pt-2.5 pb-0.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setActiveMood('all')}
            className={`shrink-0 h-8 px-3.5 rounded-full text-[12.5px] whitespace-nowrap backdrop-blur-xl transition-all ${
              activeMood === 'all'
                ? 'bg-white/[0.18] border border-white/[0.28] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_14px_rgba(0,0,0,0.35)]'
                : 'bg-[#16161a]/70 border border-white/[0.12] text-white/75 font-medium hover:text-white hover:bg-white/[0.12]'
            }`}
          >
            Semua
          </motion.button>
          {MOOD_CHIPS.map((chip) => {
            const Icon = chip.icon;
            const isActive = activeMood === chip.id;
            return (
              <motion.button
                key={chip.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setActiveMood(isActive ? 'all' : chip.id)}
                className={`shrink-0 h-8 px-3.5 rounded-full text-[12.5px] whitespace-nowrap backdrop-blur-xl flex items-center gap-1.5 transition-all ${
                  isActive
                    ? 'bg-white/[0.18] border border-white/[0.28] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_14px_rgba(0,0,0,0.35)]'
                    : 'bg-[#16161a]/70 border border-white/[0.12] text-white/75 font-medium hover:text-white hover:bg-white/[0.12]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#FF6B35]' : 'text-[#FF6B35]/85'}`} />
                <span>{chip.label}</span>
              </motion.button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 px-4 pt-4 space-y-7">
        {/* 1. Editorial Greeting + Live Quick-Resume Strip */}
        <section className="space-y-3.5">
          <div className="flex items-end justify-between gap-2">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-[12px] font-semibold text-[#FF6B35] tracking-wide">
                {greeting}, {displayName}
              </p>
              <h1 className="text-[24px] font-extrabold text-white tracking-tight leading-tight mt-0.5">
                Mau dengar apa hari ini?
              </h1>
            </motion.div>

            {liveCatalog.length > 0 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  const rand = liveCatalog[Math.floor(Math.random() * liveCatalog.length)];
                  playTrack(rand, 'Surprise Mix', liveCatalog);
                  showToast(`Memutar acak: ${rand.title}`);
                }}
                className="shrink-0 h-8 px-3 rounded-full bg-[#1C1C1E] border border-white/[0.08] hover:border-[#FF6B35]/50 text-[11.5px] font-semibold text-white/90 flex items-center gap-1.5 transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#FF6B35]" />
                <span>Acak</span>
              </motion.button>
            )}
          </div>

          {/* Interactive Live Resume Pill (shows active song right on Home) */}
          {hasActiveTrack && currentTrack.id !== 'sona-loading' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              onClick={() => setIsNowPlayingOpen(true)}
              className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-[#1C1C1E]/90 border border-white/[0.07] hover:border-[#FF6B35]/35 cursor-pointer active:scale-[0.99] transition-all shadow-md"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#121214] shrink-0">
                  <img
                    src={currentTrack.coverUrl}
                    alt={currentTrack.title}
                    className={`w-full h-full object-cover ${
                      currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                    }`}
                  />
                  {isPlaying && (
                    <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <EqualizerBars isPlaying />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isPlaying ? 'bg-[#FF6B35] live-dot' : 'bg-[#7A7A82]'
                      }`}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B35]">
                      {isPlaying ? 'Sedang diputar' : 'Lanjutkan putar'}
                    </span>
                  </div>
                  <p className="text-[13.5px] font-bold text-white truncate leading-snug">
                    {currentTrack.title}
                  </p>
                  <p className="text-[11.5px] text-[#A0A0A0] truncate leading-tight">
                    {currentTrack.artist}
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                whileTap={{ scale: 0.88 }}
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                className="w-9 h-9 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shrink-0 shadow-[0_3px_12px_rgba(255,107,53,0.4)]"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </motion.button>
            </motion.div>
          )}
        </section>

        {/* 2. TOP HITS RIGHT AT THE VERY TOP (Indonesia | Global | K-Pop) */}
        <section>
          <Reveal>
            <div className="rounded-2xl bg-[#141418] border border-white/[0.07] p-4 space-y-3.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> TOP HITS • FULL SONGS
                  </p>
                  <h2 className="text-[19px] font-extrabold text-white tracking-tight leading-tight mt-0.5">
                    Lagu Hits Terpopuler
                  </h2>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() =>
                    activeChartTracks[0] &&
                    playTrack(
                      activeChartTracks[0],
                      `Top Charts • ${activeChartTab.toUpperCase()}`,
                      activeChartTracks
                    )
                  }
                  className="w-9 h-9 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(255,107,53,0.4)] shrink-0"
                  aria-label="Putar semua chart"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </motion.button>
              </div>

              {/* Sliding Pill Segmented Control */}
              <div className="grid grid-cols-3 p-1 rounded-xl bg-[#0B0B0E] border border-white/[0.05]">
                {CHART_TABS.map((tab) => {
                  const active = activeChartTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveChartTab(tab.id)}
                      className={`relative py-1.5 rounded-lg text-[12px] font-bold transition-colors z-10 ${
                        active ? 'text-white' : 'text-[#A0A0A0] hover:text-white/85'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-chart-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-[#FF6B35] shadow-[0_2px_10px_rgba(255,107,53,0.4)] -z-10"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Ranked Chart Rows (#1 - #5) */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeChartTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="divide-y divide-white/[0.05]"
                >
                  {activeChartTracks.map((track, idx) => {
                    const isCurrent = currentTrack.id === track.id;
                    return (
                      <motion.button
                        key={track.id}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        onClick={() =>
                          playTrack(
                            track,
                            `Top Charts • ${activeChartTab.toUpperCase()}`,
                            activeChartTracks
                          )
                        }
                        className="w-full flex items-center gap-3 py-2.5 first:pt-1 last:pb-0 text-left group"
                      >
                        <span
                          className={`w-6 text-center text-[14px] font-extrabold tabular-nums shrink-0 ${
                            idx === 0
                              ? 'text-[#FF6B35]'
                              : idx < 3
                                ? 'text-white'
                                : 'text-[#7A7A82]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#1C1C1E] shrink-0">
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            loading="lazy"
                            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                              track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                            }`}
                          />
                          {isCurrent && (
                            <span className="absolute inset-0 bg-black/50 flex items-center justify-center">
                              <EqualizerBars isPlaying={isPlaying} />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13.5px] font-bold truncate ${
                              isCurrent ? 'text-[#FF6B35]' : 'text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-[11.5px] text-[#A0A0A0] truncate mt-0.5">
                            {track.artist} • {formatDuration(track.duration)}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#555] group-hover:text-white transition-colors shrink-0" />
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </Reveal>
        </section>

        {/* 3. Featured Hero Carousel with Live Dual CTAs & Progress Indicator */}
        <section>
          {heroPlaylist ? (
            <div
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              onTouchStart={() => setHeroPaused(true)}
              onTouchEnd={() => setHeroPaused(false)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={heroPlaylist.id}
                  drag="x"
                  dragDirectionLock
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.32}
                  onDragStart={() => {
                    didDragRef.current = false;
                  }}
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 12) {
                      didDragRef.current = true;
                      window.setTimeout(() => {
                        didDragRef.current = false;
                      }, 200);
                    }
                    if (info.offset.x < -55) setHeroIndex((i) => (i + 1) % heroItems.length);
                    else if (info.offset.x > 55)
                      setHeroIndex((i) => (i - 1 + heroItems.length) % heroItems.length);
                  }}
                  initial={{ opacity: 0, x: 32, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -32, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => {
                    if (didDragRef.current) return;
                    onOpenPlaylist(heroPlaylist.id);
                  }}
                  className="group relative rounded-2xl overflow-hidden bg-[#16161d] border border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.55)] cursor-pointer"
                >
                  <img
                    src={heroPlaylist.coverUrl}
                    alt={heroPlaylist.title}
                    draggable={false}
                    className="w-full h-52 object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080b] via-[#08080b]/60 to-black/15" />

                  {/* Top Metadata Pill */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10.5px] font-bold text-white">
                      <span className="live-dot w-1.5 h-1.5 rounded-full bg-[#FF6B35]" />
                      FEATURED MIX • {heroPlaylist.saves.toUpperCase()}
                    </span>
                    <span className="text-[11px] font-semibold text-white/75 bg-black/45 backdrop-blur-sm px-2 py-0.5 rounded-full">
                      {safeHeroIndex + 1}/{heroItems.length}
                    </span>
                  </div>

                  {/* Bottom Title + Dual Action Buttons */}
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 space-y-3">
                    <div className="min-w-0">
                      <p className="text-[21px] font-extrabold text-white truncate leading-tight">
                        {heroPlaylist.title}
                      </p>
                      <p className="text-[12px] text-white/75 line-clamp-1 mt-0.5">
                        {heroPlaylist.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={(e) => playHero(e, false)}
                        className="h-9 px-4 rounded-full bg-[#FF6B35] text-white text-[12.5px] font-bold flex items-center gap-1.5 shadow-[0_4px_16px_rgba(255,107,53,0.45)]"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Putar sekarang
                      </motion.button>
                      <motion.button
                        type="button"
                        aria-label="Shuffle mix"
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => playHero(e, true)}
                        className="h-9 px-3.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-white text-[12px] font-semibold flex items-center gap-1.5 hover:bg-white/25 transition-colors"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Acak
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Interactive Slide Bars */}
              {heroItems.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-3">
                  {heroItems.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setHeroIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === safeHeroIndex
                          ? 'w-7 bg-[#FF6B35]'
                          : 'w-2 bg-white/20 hover:bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Skeleton className="h-52 rounded-2xl" />
          )}
        </section>

        {/* 3. Compact 2-Column Speed Dial (Fast-Scan Native Shortcut Tiles) */}
        {speedDial.length > 1 && (
          <section>
            <Reveal>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[19px] font-extrabold text-white tracking-tight">
                  Pintasan cepat
                </h2>
              </div>
            </Reveal>
            <StaggerRow className="grid grid-cols-2 gap-2.5">
              {speedDial.map((item) => (
                <StaggerItem key={item.id}>
                  <Pressable
                    onClick={() => onOpenPlaylist(item.id)}
                    className="group w-full flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-[#1C1C1E] border border-white/[0.06] hover:border-white/[0.14] text-left shadow-sm"
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#121214]">
                      {item.isLikedSongs ? (
                        <div className="gradient-pan w-full h-full bg-gradient-to-br from-[#FF6B35] via-[#ff9a62] to-[#c2410c] flex items-center justify-center">
                          <Heart className="w-5 h-5 text-white fill-white" />
                        </div>
                      ) : (
                        <img
                          src={item.coverUrl}
                          alt={item.title}
                          loading="lazy"
                          className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ${
                            item.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                          }`}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-white truncate leading-tight">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#A0A0A0] truncate mt-0.5">
                        {item.isLikedSongs ? `${likedTrackIds.length} lagu` : item.saves}
                      </p>
                    </div>
                  </Pressable>
                </StaggerItem>
              ))}
            </StaggerRow>
          </section>
        )}

        {/* 5. Quick Picks with 1-Tap Live Refresh */}
        <section>
          <Reveal>
            <div className="flex items-end justify-between mb-2.5">
              <div>
                <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">
                  {activeMood === 'all' ? 'PILIHAN UNTUKMU' : `MOOD • ${activeMood.toUpperCase()}`}
                </p>
                <div className="flex items-center gap-2">
                  <h2 className="text-[19px] font-extrabold text-white tracking-tight leading-tight">
                    Quick picks
                  </h2>
                  {(loadingMood || isLoadingCatalog) && (
                    <Loader2 className="w-4 h-4 text-[#FF6B35] animate-spin" />
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <motion.button
                  type="button"
                  aria-label="Segarkan pilihan lagu"
                  whileTap={{ scale: 0.85, rotate: 180 }}
                  onClick={() => setPicksSeed((s) => s + 1)}
                  className="w-8 h-8 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[#CCCCCC] hover:text-white flex items-center justify-center transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => quickPicks[0] && playTrack(quickPicks[0], 'Quick picks', quickPicks)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.08] hover:bg-[#FF6B35] text-[11.5px] font-bold text-white transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Putar
                </motion.button>
              </div>
            </div>
          </Reveal>

          <AnimatePresence mode="wait" initial={false}>
            {quickPicks.length > 0 ? (
              <motion.div
                key={`picks-${activeMood}-${picksSeed}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="space-y-1 -mx-1"
              >
                {quickPicks.map((track) => (
                  <SwipeableTrackRow
                    key={track.id}
                    track={track}
                    contextName="Quick picks"
                    contextList={quickPicks}
                  />
                ))}
              </motion.div>
            ) : (
              <motion.div key="picks-loading" exit={{ opacity: 0 }} className="space-y-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* 6. Trending Full Songs Shelf */}
        {liveFeeds.trendingFull.length > 0 && (
          <section>
            <Reveal>
              <ShelfHeader
                title="Trending Full Songs"
                eyebrow="FULL TRACK STREAMING"
                onPlayAll={() =>
                  playTrack(liveFeeds.trendingFull[0], 'Trending Full Songs', liveFeeds.trendingFull)
                }
              />
            </Reveal>
            <TrackShelf tracks={liveFeeds.trendingFull} contextName="Trending Full Songs" showFullBadge />
          </section>
        )}

        {/* 7. Listen Again / Chill Full Mix */}
        {listenAgainTracks.length > 0 && (
          <section>
            <Reveal>
              <ShelfHeader
                title={playHistory.length > 0 ? 'Putar lagi' : 'Chill & Lo-Fi Full Mix'}
                eyebrow={playHistory.length > 0 ? 'BARU DIDENGARKAN' : 'SANTAI & FOKUS'}
              />
            </Reveal>
            <TrackShelf tracks={listenAgainTracks} contextName="Listen again" size="sm" showFullBadge />
          </section>
        )}

        {/* 8. Mixed For You Playlist Shelf */}
        {livePlaylists.length > 0 && (
          <section>
            <Reveal>
              <ShelfHeader title="Mixed for you" eyebrow="PLAYLIST PILIHAN" />
            </Reveal>
            <StaggerRow className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
              {livePlaylists.map((item) => (
                <StaggerItem key={item.id} className="shrink-0">
                  <Pressable
                    onClick={() => onOpenPlaylist(item.id)}
                    className="group w-36 text-left block"
                  >
                    <div className="relative w-36 h-36 rounded-2xl overflow-hidden bg-[#1C1C1E] border border-white/[0.06] shadow-lg mb-2">
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                      <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/70 group-hover:bg-[#FF6B35] text-white flex items-center justify-center shadow-md transition-colors">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </div>
                    <p className="text-[13.5px] font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11.5px] text-[#A0A0A0] line-clamp-2 mt-0.5">
                      {item.subtitle}
                    </p>
                  </Pressable>
                </StaggerItem>
              ))}
            </StaggerRow>
          </section>
        )}
      </main>
    </div>
  );
};
