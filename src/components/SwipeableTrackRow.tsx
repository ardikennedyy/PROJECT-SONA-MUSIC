import React, { useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Heart, ListPlus, MoreVertical } from 'lucide-react';
import { Track } from '../types/music';
import { usePlayer } from '../context/PlayerContext';
import { EqualizerBars } from './EqualizerBars';

interface SwipeableTrackRowProps {
  track: Track;
  contextName?: string;
  contextList?: Track[];
  showCover?: boolean;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const SwipeableTrackRow: React.FC<SwipeableTrackRowProps> = ({
  track,
  contextName,
  contextList,
  showCover = true,
}) => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    addToQueue,
    toggleLike,
    isLiked,
    openTrackOptions,
  } = usePlayer();
  const didDragRef = useRef(false);

  const isCurrent = currentTrack.id === track.id;
  const liked = isLiked(track.id);

  const x = useMotionValue(0);
  const queueBgOpacity = useTransform(x, [0, 28, 72], [0, 0.7, 1]);
  const iconScale = useTransform(x, [0, 68], [0.7, 1.15]);

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Orange Swipe-to-Queue Reveal Layer */}
      <motion.div
        style={{ opacity: queueBgOpacity }}
        className="absolute inset-0 bg-gradient-to-r from-[#FF6B35] via-[#f05a28] to-[#c2410c] flex items-center pl-4 rounded-xl pointer-events-none"
      >
        <motion.div style={{ scale: iconScale }} className="flex items-center gap-2 text-white font-bold">
          <ListPlus className="w-5 h-5" strokeWidth={2.4} />
          <span className="text-[12.5px] font-bold tracking-wide">Tambahkan ke antrean</span>
        </motion.div>
      </motion.div>

      {/* Draggable Foreground Row */}
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 112 }}
        dragElastic={{ left: 0.05, right: 0.25 }}
        dragSnapToOrigin
        style={{ x }}
        whileTap={{ scale: 0.985 }}
        onDragStart={() => {
          didDragRef.current = false;
        }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > 14) {
            didDragRef.current = true;
            window.setTimeout(() => {
              didDragRef.current = false;
            }, 180);
          }
          if (info.offset.x > 64) {
            addToQueue(track);
          }
        }}
        onClick={() => {
          if (didDragRef.current) return;
          playTrack(track, contextName, contextList);
        }}
        className={`relative z-10 flex items-center justify-between py-2 px-2 rounded-xl border transition-colors cursor-pointer select-none ${
          isCurrent
            ? 'bg-[#FF6B35]/[0.12] border-[#FF6B35]/25'
            : 'bg-[#08080b] border-transparent hover:bg-white/[0.05] active:bg-white/[0.08]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {showCover && (
            <div
              className={`relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#16161d] shadow-sm ${
                isCurrent ? 'ring-1 ring-[#FF6B35]/60' : ''
              }`}
            >
              <img
                src={track.coverUrl}
                alt={track.title}
                loading="lazy"
                className={`w-full h-full object-cover ${
                  track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                }`}
              />
              {isCurrent && (
                <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                  <EqualizerBars isPlaying={isPlaying} />
                </div>
              )}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {!showCover && isCurrent && <EqualizerBars isPlaying={isPlaying} />}
              <p
                className={`text-[14px] truncate ${
                  isCurrent ? 'text-[#FF6B35] font-bold' : 'text-white font-semibold'
                }`}
              >
                {track.title}
              </p>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {track.explicit && (
                <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[2px] bg-[#2b2b2b] text-[#cccccc] text-[9px] font-bold shrink-0">
                  E
                </span>
              )}
              {(track.isFullStream || track.isLocal) && (
                <span className="inline-flex items-center px-1.5 py-[1px] rounded bg-[#FF6B35]/15 text-[#FF6B35] text-[9px] font-extrabold tracking-wide shrink-0">
                  FULL
                </span>
              )}
              <p className="text-[13px] text-[#aaaaaa] truncate">
                {track.artist}
                {track.isFullStream ? ` • ${formatDuration(track.duration)}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.78 }}
            animate={liked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 16 }}
            aria-label={liked ? 'Remove from Favorites' : 'Save to Favorites'}
            onClick={(e) => {
              e.stopPropagation();
              toggleLike(track.id, track);
            }}
            className="p-2 text-[#aaaaaa] hover:text-white"
          >
            <Heart
              className={`w-[18px] h-[18px] transition-colors ${
                liked ? 'text-[#FF6B35] fill-[#FF6B35]' : ''
              }`}
            />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            aria-label="Opsi lagu"
            onClick={(e) => {
              e.stopPropagation();
              openTrackOptions(track);
            }}
            className="p-2 text-[#A0A0A0] hover:text-white transition-colors"
            title="Opsi lagu"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};
