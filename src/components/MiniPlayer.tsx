import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Cast, Pause, Play } from 'lucide-react';
import { usePlaybackTime, usePlayer } from '../context/PlayerContext';
import { EqualizerBars } from './EqualizerBars';
import { hexToRgba } from '../utils/colorExtractor';

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    hasActiveTrack,
    isPlaying,
    togglePlay,
    playNext,
    playPrevious,
    setIsNowPlayingOpen,
    setIsDevicesOpen,
    dominantColor,
  } = usePlayer();
  const { currentTime, duration } = usePlaybackTime();

  const didSwipeRef = useRef(false);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (!hasActiveTrack || currentTrack.id === 'sona-loading') return null;

  return (
    <div
      style={{ bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}
      className="fixed left-3 right-3 max-w-[calc(28rem-1.5rem)] mx-auto z-40"
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        whileTap={{ scale: 0.985 }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.28}
        onDragStart={() => {
          didSwipeRef.current = false;
        }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > 18) {
            didSwipeRef.current = true;
            window.setTimeout(() => {
              didSwipeRef.current = false;
            }, 180);
          }
          if (info.offset.x < -50) playNext();
          else if (info.offset.x > 50) playPrevious();
        }}
        onClick={() => {
          if (didSwipeRef.current) return;
          setIsNowPlayingOpen(true);
        }}
        className="relative h-[64px] rounded-full bg-[#16161a]/88 backdrop-blur-lg border border-white/[0.16] shadow-[0_12px_32px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.18)] overflow-hidden cursor-pointer select-none"
      >
        {/* Song-colour living glow */}
        <div
          aria-hidden="true"
          style={{
            background: `linear-gradient(100deg, ${hexToRgba(dominantColor, 0.48)} 0%, rgba(22,22,26,0) 64%)`,
          }}
          className="absolute inset-0 pointer-events-none transition-all duration-700"
        />
        <div className="relative flex items-center justify-between h-full pl-2 pr-2 gap-2">
          {/* Left: Circular Cover 48px + Track Title (1 line ellipsis) & Artist */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 bg-[#2A2A2E] ring-1 ring-white/20 shadow-md">
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                decoding="async"
                className={`w-full h-full object-cover ${
                  currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                }`}
              />
              {isPlaying && (
                <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <EqualizerBars isPlaying={isPlaying} />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold text-white truncate leading-tight">
                {currentTrack.title}
              </p>
              <p className="text-[12px] font-medium text-[#B3B3B3] truncate leading-tight mt-0.5">
                {currentTrack.artist}
              </p>
            </div>
          </div>

          {/* Right: Cast + Circular Play/Pause Button (min 48px touch targets) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              aria-label="Connect to a device"
              onClick={(e) => {
                e.stopPropagation();
                setIsDevicesOpen(true);
              }}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center text-[#A0A0A0] hover:text-white active:scale-95 transition-all duration-200"
            >
              <Cast className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center active:scale-95 transition-transform duration-150"
            >
              <span
                className={`w-10 h-10 rounded-full bg-[#FF6B35] text-white flex items-center justify-center ${
                  isPlaying
                    ? 'play-glow-pulse'
                    : 'shadow-[0_4px_12px_rgba(255,107,53,0.4)]'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </span>
            </button>
          </div>
        </div>

        {/* GPU-composited 120Hz thin bottom progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white/15 overflow-hidden">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#FF6B35] to-[#ffa066] shadow-[0_0_8px_rgba(255,107,53,0.8)] will-change-transform transition-transform duration-100 ease-linear"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </motion.div>
    </div>
  );
};
