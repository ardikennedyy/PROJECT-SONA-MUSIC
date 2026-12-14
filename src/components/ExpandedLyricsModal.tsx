import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronDown,
  CloudRain,
  ListPlus,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { hexToRgba } from '../utils/colorExtractor';

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const ExpandedLyricsModal: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    dominantColor,
    isShuffle,
    isSmartShuffle,
    repeatMode,
    ambient,
    sleepTimerMode,
    sleepRemainingSeconds,
    isLyricsLoading,
    isLyricsSynced,
    togglePlay,
    playNext,
    playPrevious,
    seek,
    toggleLike,
    isLiked,
    toggleShuffle,
    toggleSmartShuffle,
    cycleRepeatMode,
    openSaveToPlaylist,
    setIsLyricsExpanded,
    setIsLyricsCardOpen,
    setIsSoundscapesOpen,
    showToast,
  } = usePlayer();

  const [disliked, setDisliked] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);

  const liked = isLiked(currentTrack.id);
  const hasAmbientActive = ambient.rain > 0 || ambient.vinyl > 0 || ambient.wind > 0;
  const hasTimerActive = sleepTimerMode !== 'off';

  const displayTime = isScrubbing && scrubTime !== null ? scrubTime : currentTime;
  const progressPct = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;

  const activeIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < currentTrack.lyrics.length; i++) {
      if (displayTime >= currentTrack.lyrics[i].time) idx = i;
      else break;
    }
    return idx;
  }, [currentTrack.lyrics, displayTime]);

  useEffect(() => {
    if (activeRef.current && listRef.current) {
      const container = listRef.current;
      const el = activeRef.current;
      const top = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, [activeIndex]);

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
    seek(t);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    const t = calcTimeFromClientX(e.clientX);
    setScrubTime(t);
    seek(t);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsScrubbing(false);
    setScrubTime(null);
  };

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="fixed inset-0 z-[65] max-w-md mx-auto bg-[#0A0A0D] flex flex-col overflow-hidden"
    >
      {/* Solid Opaque Base + Adaptive Color Overlay */}
      <div
        style={{
          background: `linear-gradient(180deg, ${hexToRgba(dominantColor, 0.72)} 0%, ${hexToRgba(
            dominantColor,
            0.28
          )} 52%, #0A0A0D 100%)`,
        }}
        className="absolute inset-0 pointer-events-none transition-colors duration-700"
      />

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col h-full px-6 pt-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))]">
        {/* Header */}
        <header className="flex items-center justify-between mb-3 shrink-0">
          <button
            type="button"
            aria-label="Close lyrics"
            onClick={() => setIsLyricsExpanded(false)}
            className="w-10 h-10 -ml-1 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center active:scale-90 transition-all"
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0 px-2 flex-1 justify-center">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-8 h-8 rounded-md object-cover shrink-0"
            />
            <div className="min-w-0 text-left">
              <p className="text-[14px] text-white font-bold truncate leading-tight">
                {currentTrack.title}
              </p>
              <p className="text-[11.5px] text-white/70 truncate leading-tight mt-0.5 flex items-center gap-1.5">
                <span className="truncate">{currentTrack.artist}</span>
                {isLyricsSynced && (
                  <span className="shrink-0 px-1.5 py-0.2 rounded bg-[#FF6B35]/20 text-[#FF6B35] text-[9.5px] font-extrabold tracking-wide">
                    LIVE SYNC
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLyricsCardOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold active:scale-95 transition-all shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            Card
          </button>
        </header>

        {/* Synced Lyrics List */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto no-scrollbar space-y-5 py-6 pr-2"
        >
          {isLyricsLoading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-white/70">
              <Loader2 className="w-7 h-7 text-[#FF6B35] animate-spin" />
              <p className="text-[13.5px] font-medium">Mencari lirik tersinkronisasi...</p>
            </div>
          ) : (
            currentTrack.lyrics.map((line, idx) => {
              const isActive = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <button
                  key={`${line.time}-${idx}`}
                  ref={isActive ? activeRef : undefined}
                  type="button"
                  onClick={() => seek(line.time)}
                  className={`block w-full text-left text-[22px] leading-snug tracking-tight transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'text-white font-extrabold scale-[1.02] origin-left'
                      : isPast
                        ? 'text-white/45 hover:text-white/80 font-bold'
                        : 'text-white/30 hover:text-white/75 font-bold'
                  }`}
                >
                  {line.text}
                </button>
              );
            })
          )}
        </div>

        {/* Full Bottom Playback & Action Controls (matching NowPlaying) */}
        <div className="pt-3 shrink-0 border-t border-white/[0.08] space-y-3">
          {/* Action Pills Row */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="flex items-center rounded-full bg-white/[0.11] shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.82 }}
                onClick={() => {
                  setDisliked(false);
                  toggleLike(currentTrack.id, currentTrack);
                }}
                className="flex items-center gap-1.5 pl-3.5 pr-3 py-1.5 text-[12.5px] font-semibold text-white"
              >
                <ThumbsUp
                  className={`w-3.5 h-3.5 ${
                    liked ? 'fill-[#FF6B35] text-[#FF6B35]' : 'text-white/85'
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
                className="pl-2.5 pr-3 py-1.5 text-white/85 hover:text-white active:scale-90 transition-transform"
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
              onClick={() => setIsSoundscapesOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold shrink-0 active:scale-95 transition-all ${
                hasAmbientActive || hasTimerActive
                  ? 'bg-[#FF6B35] text-white'
                  : 'bg-white/[0.11] hover:bg-white/[0.18] text-white'
              }`}
            >
              {hasTimerActive ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <CloudRain className="w-3.5 h-3.5" />
              )}
              {sleepRemainingSeconds !== null
                ? `${Math.ceil(sleepRemainingSeconds / 60)}m`
                : hasAmbientActive
                  ? 'Ambient On'
                  : 'Ambient'}
            </button>

            <button
              type="button"
              onClick={() => setIsLyricsCardOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.11] hover:bg-white/[0.18] text-[12.5px] font-semibold text-white shrink-0 active:scale-95 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>

          {/* Continuous Drag Scrubber */}
          <div>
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
              className="group relative w-full py-2 cursor-pointer flex items-center touch-none"
            >
              <div
                className={`w-full bg-white/25 rounded-full relative transition-[height] duration-150 ${
                  isScrubbing ? 'h-[5px]' : 'h-[3px]'
                }`}
              >
                <div
                  className="h-full bg-[#FF6B35] rounded-full relative"
                  style={{ width: `${progressPct}%` }}
                >
                  <div
                    className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-md transition-transform duration-150 ${
                      isScrubbing ? 'w-4 h-4 scale-110' : 'w-3 h-3 group-hover:scale-125'
                    }`}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-between -mt-0.5 text-[11px] text-white/70 tabular-nums">
              <span>{formatTime(displayTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Full 5-Button Media Controls */}
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              aria-label="Shuffle"
              onClick={() => {
                if (isSmartShuffle) toggleShuffle();
                else if (isShuffle) toggleShuffle();
                else toggleSmartShuffle();
              }}
              className={`relative p-2 active:scale-90 transition-transform ${
                isShuffle || isSmartShuffle ? 'text-[#FF6B35]' : 'text-white/55 hover:text-white'
              }`}
            >
              <Shuffle className="w-5 h-5" />
              {(isShuffle || isSmartShuffle) && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#FF6B35]" />
              )}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.84 }}
              aria-label="Previous track"
              onClick={playPrevious}
              className="p-2 text-white"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 450, damping: 20 }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={togglePlay}
              className="w-16 h-16 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_6px_22px_rgba(255,107,53,0.45)]"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-current" />
              ) : (
                <Play className="w-7 h-7 fill-current ml-1" />
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.84 }}
              aria-label="Next track"
              onClick={playNext}
              className="p-2 text-white"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </motion.button>

            <button
              type="button"
              aria-label="Repeat"
              onClick={cycleRepeatMode}
              className={`relative p-2 active:scale-90 transition-transform ${
                repeatMode !== 'off' ? 'text-[#FF6B35]' : 'text-white/55 hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
              {repeatMode !== 'off' && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#FF6B35]" />
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
