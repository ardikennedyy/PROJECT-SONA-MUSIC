import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ListMusic, Trash2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { EqualizerBars } from './EqualizerBars';

export const QueueDrawer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    queue,
    playTrack,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    setIsQueueOpen,
  } = usePlayer();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsQueueOpen(false)}
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[82vh] flex flex-col rounded-t-3xl bg-[#121214] border-t border-white/[0.09] p-5 pb-8 text-white shadow-2xl"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center">
              <ListMusic className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[18px] font-extrabold text-white tracking-tight">Antrean Putar</h2>
              <p className="text-[11.5px] text-[#A0A0A0]">{queue.length} lagu berikutnya</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {queue.length > 0 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={clearQueue}
                className="px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[12px] font-semibold text-[#A0A0A0] hover:text-white transition-colors"
              >
                Hapus
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              aria-label="Close queue"
              onClick={() => setIsQueueOpen(false)}
              className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[#A0A0A0] hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Scrollable Queue Content */}
        <div className="overflow-y-auto no-scrollbar space-y-5 flex-1">
          {/* Now Playing */}
          <div>
            <p className="text-[11px] font-bold text-[#FF6B35] uppercase tracking-wider mb-2">
              Sedang diputar
            </p>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FF6B35]/[0.12] border border-[#FF6B35]/30">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#1C1C1E] shrink-0">
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className={`w-full h-full object-cover ${
                    currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                  }`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <EqualizerBars isPlaying={isPlaying} />
                  <p className="text-[14px] text-[#FF6B35] font-bold truncate">
                    {currentTrack.title}
                  </p>
                </div>
                <p className="text-[12px] text-[#CCCCCC] truncate mt-0.5">{currentTrack.artist}</p>
              </div>
            </div>
          </div>

          {/* Next In Queue */}
          <div>
            <p className="text-[11px] font-bold text-[#A0A0A0] uppercase tracking-wider mb-2">
              Berikutnya ({queue.length})
            </p>

            {queue.length === 0 ? (
              <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] py-8 px-4 text-center text-[13px] text-[#A0A0A0]">
                Antrean masih kosong. Geser kanan pada lagu mana pun untuk menambahkannya ke sini!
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
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#121214] shrink-0">
                        <img
                          src={track.coverUrl}
                          alt={track.title}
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
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={() => reorderQueue(idx, idx - 1)}
                        className="p-1.5 text-[#A0A0A0] hover:text-white disabled:opacity-25 active:scale-90 transition-all"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={idx === queue.length - 1}
                        onClick={() => reorderQueue(idx, idx + 1)}
                        className="p-1.5 text-[#A0A0A0] hover:text-white disabled:opacity-25 active:scale-90 transition-all"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove from queue"
                        onClick={() => removeFromQueue(idx)}
                        className="p-1.5 text-[#A0A0A0] hover:text-[#FF6B35] active:scale-90 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
