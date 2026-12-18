import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Cast,
  ChevronDown,
  ChevronUp,
  CloudRain,
  ListPlus,
  MicVocal,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_COVER_URL } from '../data/mockData';
import { usePlaybackTime, usePlayer } from '../context/PlayerContext';
import { hexToRgba } from '../utils/colorExtractor';
import { MarqueeText } from '../components/MarqueeText';
import { EqualizerBars } from '../components/EqualizerBars';

type PlayerMode = 'song' | 'visualizer';
type BottomTab = 'up-next' | 'related';

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface NowPlayingScreenProps {
  onOpenArtist?: (artistName: string) => void;
}

export const NowPlayingScreen: React.FC<NowPlayingScreenProps> = ({ onOpenArtist }) => {
  const {
    currentTrack,
    isPlaying,
    dominantColor,
    queue,
    isShuffle,
    isSmartShuffle,
    repeatMode,
    audioEffects,
    ambient,
    sleepTimerMode,
    sleepRemainingSeconds,
    togglePlay,
    playNext,
    playPrevious,
    playTrack,
    seek,
    toggleLike,
    isLiked,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    toggleShuffle,
    toggleSmartShuffle,
    cycleRepeatMode,
    setIsNowPlayingOpen,
    setIsEffectsOpen,
    setIsDevicesOpen,
    setIsLyricsExpanded,
    setIsSoundscapesOpen,
    setIsLyricsCardOpen,
    openSaveToPlaylist,
    showToast,
    liveCatalog,
  } = usePlayer();
  const { currentTime, duration } = usePlaybackTime();

  const hasAmbientActive = ambient.rain > 0 || ambient.vinyl > 0 || ambient.wind > 0;
  const hasTimerActive = sleepTimerMode !== 'off';

  const [mode, setMode] = useState<PlayerMode>('song');
  const [activeSheetTab, setActiveSheetTab] = useState<BottomTab | null>(null);
  const [disliked, setDisliked] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  const scrubberRef = useRef<HTMLDivElement>(null);

  // Reset dislike state when switching songs & lock background page scroll
  useEffect(() => {
    setDisliked(false);
  }, [currentTrack.id]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const liked = isLiked(currentTrack.id);
  const displayTime = isScrubbing && scrubTime !== null ? scrubTime : currentTime;
  const progressPct = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;

  const relatedTracks = useMemo(() => {
    const others = liveCatalog.filter((t) => t.id !== currentTrack.id);
    // Prioritize YouTube Music hits & same-genre songs first so recommendations match the vibe!
    const ytHits = others.filter((t) => Boolean(t.youtubeVideoId));
    const rest = others.filter((t) => !t.youtubeVideoId);
    return [...ytHits, ...rest].slice(0, 12);
  }, [liveCatalog, currentTrack.id]);

  // Smooth continuous pointer drag scrubbing
  const calcTimeFromClientX = (clientX: number) => {
    if (!scrubberRef.current) return currentTime;
    const rect = scrubberRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    const t = calcTimeFromClientX(e.clientX);
    setScrubTime(t);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    const t = calcTimeFromClientX(e.clientX);
    setScrubTime(t);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    const finalTime = calcTimeFromClientX(e.clientX);
    setIsScrubbing(false);
    setScrubTime(null);
    seek(finalTime);
  };

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 32, mass: 0.9 }}
      className="fixed inset-0 h-[100dvh] z-50 max-w-md mx-auto flex flex-col bg-[#080808] overflow-hidden"
    >
      {/* Solid Opaque Base + Smooth Adaptive Color Gradient Layer (prevents any bleed-through) */}
      <div
        style={{
          background: `linear-gradient(180deg, ${hexToRgba(
            dominantColor,
            0.78
          )} 0%, ${hexToRgba(dominantColor, 0.28)} 48%, #0a0a0a 85%, #060606 100%)`,
        }}
        className="absolute inset-0 pointer-events-none transition-all duration-700"
      />

      {/* Top Floating iOS Dock Header: Swipe-Down to Minimize + Song/Visualizer Pill + Cast & EQ */}
      <motion.header
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.4 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 45 || info.velocity.y > 260) {
            setIsNowPlayingOpen(false);
          }
        }}
        className="relative z-10 px-3 pt-[calc(10px+env(safe-area-inset-top,0px))] pb-1 shrink-0 touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="h-[52px] px-2 rounded-full bg-[#16161a]/75 backdrop-blur-lg border border-white/[0.16] shadow-[0_10px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-between">
          <button
            type="button"
            aria-label="Minimize player"
            onClick={() => setIsNowPlayingOpen(false)}
            className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white hover:bg-white/[0.16] flex items-center justify-center active:scale-90 transition-all shrink-0"
          >
            <ChevronDown className="w-5 h-5" />
          </button>

          {/* Smooth Sliding Pill Switcher */}
          <div className="relative flex items-center p-1 rounded-full bg-black/35 border border-white/[0.12]">
            {(
              [
                { id: 'song', label: 'Song' },
                { id: 'visualizer', label: 'Visualizer' },
              ] as { id: PlayerMode; label: string }[]
            ).map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`relative z-10 px-3.5 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                    active ? 'text-white' : 'text-white/60 hover:text-white/85'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="player-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white/20 border border-white/20 -z-10"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Cast to device"
              onClick={() => setIsDevicesOpen(true)}
              className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white hover:bg-white/[0.16] flex items-center justify-center active:scale-90 transition-all"
            >
              <Cast className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Audio Effects & Equalizer"
              onClick={() => setIsEffectsOpen(true)}
              className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white hover:bg-white/[0.16] flex items-center justify-center active:scale-90 transition-all"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Main Player Body — responsive for compact & tall mobile screens */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-5 pt-1 pb-2 overflow-y-auto no-scrollbar">
        {/* Swipeable Square Cover Art (clamped so controls & lyrics dock always fit on mobile) */}
        <div className="my-auto py-2 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTrack.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: isPlaying ? 1 : 0.94 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              drag="x"
              dragDirectionLock
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.28}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70) playNext();
                else if (info.offset.x > 70) playPrevious();
              }}
              style={{
                boxShadow: isPlaying
                  ? `0 20px 56px ${hexToRgba(dominantColor, 0.58)}, 0 0 0 1px rgba(255,255,255,0.06)`
                  : '0 18px 48px rgba(0,0,0,0.72)',
                transition: 'box-shadow 0.8s ease',
              }}
              className="w-full max-w-[min(76vw,300px)] aspect-square rounded-2xl overflow-hidden bg-[#141414] relative cursor-grab active:cursor-grabbing select-none"
            >
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                draggable={false}
                className={`w-full h-full object-cover transition-all duration-500 ${
                  mode === 'visualizer'
                    ? 'scale-[1.45] brightness-[0.38]'
                    : currentTrack.coverUrl.includes('i.ytimg.com')
                      ? 'scale-[1.35]'
                      : ''
                }`}
              />
              {mode === 'visualizer' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-6"
                >
                  <div className="flex items-end justify-center gap-1.5 h-28 w-full max-w-[220px]">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <motion.div
                        key={i}
                        animate={
                          isPlaying
                            ? {
                                height: [
                                  `${18 + ((i * 19) % 45)}%`,
                                  `${48 + ((i * 31) % 52)}%`,
                                  `${15 + ((i * 13) % 35)}%`,
                                ],
                              }
                            : { height: '12%' }
                        }
                        transition={{
                          duration: 0.42 + (i % 5) * 0.11,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut',
                        }}
                        className="flex-1 rounded-full bg-white/90"
                      />
                    ))}
                  </div>
                  <span className="mt-4 text-[11px] uppercase tracking-widest text-white/75 font-semibold">
                    Live Spectrum • {audioEffects.eqPreset}
                  </span>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Title & Artist */}
        <div className="mt-1 mb-3.5">
          <MarqueeText
            text={currentTrack.title}
            className="text-[23px] font-extrabold text-white tracking-tight leading-snug"
          />
          <button
            type="button"
            onClick={() => onOpenArtist?.(currentTrack.artist)}
            className="text-[15px] text-white/70 hover:text-white hover:underline truncate mt-0.5 block text-left"
          >
            {currentTrack.artist}
          </button>
        </div>

        {/* Horizontal Action Pills (compact so Like, Save, Lirik all fit on 360px phones) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mb-3.5 -mx-1 px-1">
          <div className="flex items-center rounded-full bg-white/[0.11] shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.82 }}
              onClick={() => {
                setDisliked(false);
                toggleLike(currentTrack.id, currentTrack);
              }}
              className="flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 text-[12.5px] font-semibold text-white"
            >
              <ThumbsUp
                className={`w-3.5 h-3.5 transition-transform ${
                  liked ? 'fill-[#FF6B35] text-[#FF6B35] scale-110' : 'text-white/85'
                }`}
              />
              <span>{liked ? '14K' : '13.9K'}</span>
            </motion.button>
            <div className="w-px h-3.5 bg-white/15" />
            <button
              type="button"
              aria-label="Dislike"
              onClick={() => {
                setDisliked((d) => !d);
                showToast(disliked ? 'Dislike removed' : 'We’ll tune your recommendations');
              }}
              className="pl-2 pr-2.5 py-1.5 text-white/85 hover:text-white active:scale-90 transition-transform"
            >
              <ThumbsDown className={`w-3.5 h-3.5 ${disliked ? 'fill-white text-white' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openSaveToPlaylist(currentTrack)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.11] hover:bg-white/[0.18] text-[12.5px] font-semibold text-white shrink-0 active:scale-95 transition-all"
          >
            <ListPlus className="w-3.5 h-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={() => setIsLyricsExpanded(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/40 hover:bg-[#FF6B35]/30 text-[12.5px] font-bold text-[#FF6B35] shrink-0 active:scale-95 transition-all"
          >
            <MicVocal className="w-3.5 h-3.5" />
            Lirik
          </button>

          <button
            type="button"
            onClick={() => setIsSoundscapesOpen(true)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold shrink-0 active:scale-95 transition-all ${
              hasAmbientActive || hasTimerActive
                ? 'bg-white text-[#030303]'
                : 'bg-white/[0.11] hover:bg-white/[0.18] text-white'
            }`}
          >
            {hasTimerActive ? <Moon className="w-4 h-4" /> : <CloudRain className="w-4 h-4" />}
            {sleepRemainingSeconds !== null
              ? `${Math.ceil(sleepRemainingSeconds / 60)}m`
              : hasAmbientActive
                ? 'Ambient On'
                : 'Ambient'}
          </button>

          <button
            type="button"
            onClick={() => setIsLyricsCardOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.11] hover:bg-white/[0.18] text-[13px] font-semibold text-white shrink-0 active:scale-95 transition-all"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
        </div>

        {/* Continuous Drag-Scrubbing Timeline */}
        <section className="mb-4">
          <div
            ref={scrubberRef}
            role="slider"
            aria-label="Seek audio position"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={Math.round(displayTime)}
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="group relative w-full py-2.5 cursor-pointer flex items-center touch-none"
          >
            <div
              className={`w-full bg-white/25 rounded-full relative transition-[height] duration-150 ${
                isScrubbing ? 'h-[5px]' : 'h-[3px]'
              }`}
            >
              <div
                className="h-full bg-gradient-to-r from-[#FF6B35] to-[#ffa066] rounded-full relative shadow-[0_0_10px_rgba(255,107,53,0.65)]"
                style={{ width: `${progressPct}%` }}
              >
                <div
                  className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,107,53,0.85)] transition-transform duration-150 ${
                    isScrubbing ? 'w-4 h-4 scale-110 ring-2 ring-[#FF6B35]' : 'w-3 h-3 group-hover:scale-125'
                  }`}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between -mt-1 text-[11px] text-white/70 tabular-nums">
            <span>{formatTime(displayTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </section>

        {/* Main Media Controls */}
        <section className="flex items-center justify-between mb-1">
          <button
            type="button"
            aria-label="Shuffle"
            onClick={() => {
              if (isSmartShuffle) toggleShuffle();
              else if (isShuffle) toggleShuffle();
              else toggleSmartShuffle();
            }}
            className={`relative p-2 active:scale-90 transition-transform ${
              isShuffle || isSmartShuffle ? 'text-[#FF6B35]' : 'text-white/50 hover:text-white'
            }`}
          >
            <Shuffle className="w-5 h-5" />
            {(isShuffle || isSmartShuffle) && (
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FF6B35]" />
            )}
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            aria-label="Previous track"
            onClick={playPrevious}
            className="p-2 text-white"
          >
            <SkipBack className="w-8 h-8 fill-current" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 450, damping: 20 }}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlay}
            className={`w-[68px] h-[68px] rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_8px_28px_rgba(255,107,53,0.45)] ${
              isPlaying ? 'play-glow-pulse' : ''
            }`}
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 fill-current" />
            ) : (
              <Play className="w-8 h-8 fill-current ml-1" />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            aria-label="Next track"
            onClick={playNext}
            className="p-2 text-white"
          >
            <SkipForward className="w-8 h-8 fill-current" />
          </motion.button>

          <button
            type="button"
            aria-label="Repeat"
            onClick={cycleRepeatMode}
            className={`relative p-2 active:scale-90 transition-transform ${
              repeatMode !== 'off' ? 'text-[#FF6B35]' : 'text-white/50 hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-5 h-5" />
            ) : (
              <Repeat className="w-5 h-5" />
            )}
            {repeatMode !== 'off' && (
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FF6B35]" />
            )}
          </button>
        </section>
      </div>

      {/* Swipe-Up Floating iOS Dock Pill */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.4, bottom: 0.05 }}
        onDragEnd={(_, info) => {
          if (info.offset.y < -24 || info.velocity.y < -180) {
            setActiveSheetTab('related');
          }
        }}
        className="relative z-10 shrink-0 px-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-1 touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="flex justify-center mb-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/55 tracking-wide">
            <ChevronUp className="w-3 h-3 text-[#FF6B35]" /> Geser ke atas
          </span>
        </div>
        <div className="h-[54px] p-1.5 rounded-full bg-[#16161a]/86 backdrop-blur-lg border border-white/[0.16] shadow-[0_12px_32px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] grid grid-cols-3 gap-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setActiveSheetTab('up-next')}
            className="h-full rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-[11.5px] font-bold tracking-wide text-white transition-all flex items-center justify-center"
          >
            Antrean ({queue.length})
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsLyricsExpanded(true)}
            className="h-full rounded-full bg-[#FF6B35]/20 hover:bg-[#FF6B35]/30 border border-[#FF6B35]/40 text-[11.5px] font-bold tracking-wide text-[#FF6B35] transition-all flex items-center justify-center gap-1"
          >
            <MicVocal className="w-3.5 h-3.5" />
            Lirik
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setActiveSheetTab('related')}
            className="h-full rounded-full bg-white/[0.1] hover:bg-white/[0.18] border border-white/[0.12] text-[11.5px] font-bold tracking-wide text-white transition-all flex items-center justify-center"
          >
            Rekomendasi
          </motion.button>
        </div>
      </motion.div>

      {/* Smooth Expandable Bottom Sheet for Antrean & Rekomendasi (drag down to close) */}
      <AnimatePresence>
        {activeSheetTab && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 330, damping: 34 }}
            className="absolute inset-x-0 bottom-0 top-12 z-30 bg-[#111115] rounded-t-3xl border-t border-white/[0.1] flex flex-col overflow-hidden shadow-[0_-20px_60px_rgba(0,0,0,0.85)]"
          >
            {/* Swipe-Down Sheet Header */}
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.05, bottom: 0.35 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 40 || info.velocity.y > 250) {
                  setActiveSheetTab(null);
                }
              }}
              className="px-4 pt-2.5 pb-3 border-b border-white/[0.07] shrink-0 touch-none cursor-grab active:cursor-grabbing bg-[#15151A]"
            >
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#1C1C1E] shrink-0 ring-1 ring-[#FF6B35]/50">
                    <img
                      src={currentTrack.coverUrl}
                      alt={currentTrack.title}
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_COVER_URL;
                      }}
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
                    <p className="text-[13.5px] font-bold text-white truncate">
                      {currentTrack.title}
                    </p>
                    <p className="text-[11.5px] text-[#A0A0A0] truncate">{currentTrack.artist}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    onClick={togglePlay}
                    className="w-9 h-9 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_3px_12px_rgba(255,107,53,0.4)]"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    aria-label="Close panel"
                    onClick={() => setActiveSheetTab(null)}
                    className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-white/80 hover:text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Sliding Orange Pill Tabs */}
            <div className="px-4 py-3 shrink-0 bg-[#111115]">
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#1A1A20] border border-white/[0.06]">
                {(
                  [
                    { id: 'up-next', label: `Antrean (${queue.length})` },
                    { id: 'related', label: 'Rekomendasi' },
                  ] as { id: BottomTab; label: string }[]
                ).map((tab) => {
                  const isActive = activeSheetTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSheetTab(tab.id)}
                      className={`relative py-2 rounded-lg text-[12px] font-bold tracking-wide transition-colors z-10 ${
                        isActive ? 'text-white' : 'text-[#A0A0A0] hover:text-white/85'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sheet-pill-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#FF6B35] shadow-[0_3px_12px_rgba(255,107,53,0.4)] -z-10"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sheet Body */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-6">
              {activeSheetTab === 'up-next' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FF6B35]/[0.12] border border-[#FF6B35]/30">
                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#1C1C1E] shrink-0">
                      <img
                        src={currentTrack.coverUrl}
                        alt={currentTrack.title}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_COVER_URL;
                        }}
                        className={`w-full h-full object-cover ${
                          currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <EqualizerBars isPlaying={isPlaying} />
                        <p className="text-[14px] font-bold text-[#FF6B35] truncate">
                          {currentTrack.title}
                        </p>
                      </div>
                      <p className="text-[12px] text-[#CCCCCC] truncate">{currentTrack.artist}</p>
                    </div>
                  </div>

                  {queue.length === 0 ? (
                    <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] text-center text-[#A0A0A0] text-[13px] py-10 px-4">
                      Belum ada lagu di antrean. Ketuk <strong className="text-white">+</strong> di tab Rekomendasi untuk menambahkan!
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                      {queue.map((track, idx) => (
                        <div
                          key={`${track.id}-${idx}`}
                          className="flex items-center justify-between gap-2 p-2.5 hover:bg-white/[0.04] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              playTrack(track);
                              removeFromQueue(idx);
                            }}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#121214] shrink-0">
                              <img
                                src={track.coverUrl}
                                alt={track.title}
                                onError={(e) => {
                                  e.currentTarget.src = DEFAULT_COVER_URL;
                                }}
                                className={`w-full h-full object-cover ${
                                  track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                                }`}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-semibold text-white truncate">
                                {track.title}
                              </p>
                              <p className="text-[11.5px] text-[#A0A0A0] truncate">{track.artist}</p>
                            </div>
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => reorderQueue(idx, idx - 1)}
                              className="p-1.5 text-[#A0A0A0] hover:text-white disabled:opacity-25"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === queue.length - 1}
                              onClick={() => reorderQueue(idx, idx + 1)}
                              className="p-1.5 text-[#A0A0A0] hover:text-white disabled:opacity-25"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromQueue(idx)}
                              className="p-1.5 text-[#A0A0A0] hover:text-[#FF6B35]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeSheetTab === 'related' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#FF6B35] font-bold px-1">
                    Rekomendasi berikutnya untukmu
                  </p>
                  <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                    {relatedTracks.map((track) => (
                      <div
                        key={track.id}
                        className="flex items-center justify-between gap-2 p-2.5 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => playTrack(track, 'Recommended', relatedTracks)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#121214] shrink-0">
                            <img
                              src={track.coverUrl}
                              alt={track.title}
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_COVER_URL;
                              }}
                              className={`w-full h-full object-cover ${
                                track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-semibold text-white truncate">
                              {track.title}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="px-1.5 py-[0.5px] rounded bg-[#FF6B35]/15 text-[#FF6B35] text-[9px] font-extrabold shrink-0">
                                FULL
                              </span>
                              <p className="text-[11.5px] text-[#A0A0A0] truncate">
                                {track.artist} • {formatTime(track.duration)}
                              </p>
                            </div>
                          </div>
                        </button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          aria-label={`Add ${track.title} to queue`}
                          onClick={() => addToQueue(track)}
                          className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-[#FF6B35] text-[#CCCCCC] hover:text-white flex items-center justify-center transition-colors shrink-0"
                        >
                          <ListPlus className="w-4 h-4" />
                        </motion.button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
