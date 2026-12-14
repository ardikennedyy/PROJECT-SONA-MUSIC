import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Heart, ListPlus, Music2, Plus, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

const QUICK_COLORS = ['#FF6B35', '#ea580c', '#0ea5e9', '#f59e0b', '#10b981'];

export const SaveToPlaylistModal: React.FC = () => {
  const {
    trackToSave,
    customPlaylists,
    isLiked,
    toggleLike,
    toggleTrackInPlaylist,
    createCustomPlaylist,
    addToQueue,
    closeSaveToPlaylist,
  } = usePlayer();

  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  if (!trackToSave) return null;

  const liked = isLiked(trackToSave.id);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const color = QUICK_COLORS[customPlaylists.length % QUICK_COLORS.length];
    const pl = createCustomPlaylist(newTitle, color);
    if (pl) {
      toggleTrackInPlaylist(pl.id, trackToSave);
    }
    setNewTitle('');
    setCreating(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={closeSaveToPlaylist}
      className="fixed inset-0 z-[70] bg-black/75 flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[82vh] flex flex-col rounded-t-2xl bg-[#121212] border-t border-white/10 p-5 pb-7 text-white shadow-2xl"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4 shrink-0" />

        {/* Track Preview Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={trackToSave.coverUrl}
              alt={trackToSave.title}
              className="w-11 h-11 rounded-[4px] object-cover shrink-0 bg-[#212121]"
            />
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-white truncate">{trackToSave.title}</p>
              <p className="text-[12px] text-[#aaaaaa] truncate">{trackToSave.artist}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={closeSaveToPlaylist}
            className="p-2 text-[#aaaaaa] hover:text-white rounded-full hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Save to Playlist Header + Quick Create */}
        <div className="flex items-center justify-between pt-4 pb-2 shrink-0">
          <h3 className="text-[15px] font-bold text-white">Save to playlist</h3>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#212121] hover:bg-[#2b2b2b] text-[12px] font-semibold text-white active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            New playlist
          </button>
        </div>

        {creating && (
          <form onSubmit={handleQuickCreate} className="flex gap-2 mb-3 shrink-0">
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New playlist name..."
              className="flex-1 bg-[#212121] text-white placeholder:text-[#aaaaaa] rounded-lg px-3 py-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-white/40"
            />
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="px-4 py-2 rounded-lg bg-white text-[#030303] text-[13px] font-bold disabled:opacity-40"
            >
              Add
            </button>
          </form>
        )}

        {/* Playlist Checkbox List */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 py-1">
          {/* Favorites */}
          <button
            type="button"
            onClick={() => toggleLike(trackToSave.id, trackToSave)}
            className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#181818] active:bg-[#212121] transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-gradient-to-br from-[#FF6B35] to-[#c2410c] flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 text-white fill-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-white">Favorites</p>
                <p className="text-[12px] text-[#aaaaaa]">Your liked songs</p>
              </div>
            </div>
            <span
              className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                liked ? 'bg-white border-white text-[#030303]' : 'border-white/30'
              }`}
            >
              {liked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </button>

          {/* Custom Playlists */}
          {customPlaylists.map((pl) => {
            const included = pl.trackIds.includes(trackToSave.id);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => toggleTrackInPlaylist(pl.id, trackToSave)}
                className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#181818] active:bg-[#212121] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    style={{ backgroundColor: pl.dominantColor }}
                    className="w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0"
                  >
                    <Music2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-white truncate">{pl.title}</p>
                    <p className="text-[12px] text-[#aaaaaa] truncate">{pl.subtitle}</p>
                  </div>
                </div>
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                    included ? 'bg-white border-white text-[#030303]' : 'border-white/30'
                  }`}
                >
                  {included && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}

          {customPlaylists.length === 0 && (
            <p className="text-[12px] text-[#717171] text-center py-4">
              Tap &quot;+ New playlist&quot; above to create your first custom playlist.
            </p>
          )}
        </div>

        {/* Quick Queue Action */}
        <div className="pt-3 mt-2 border-t border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => {
              addToQueue(trackToSave);
              closeSaveToPlaylist();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#212121] hover:bg-[#2b2b2b] text-[13px] font-semibold text-white active:scale-[0.98] transition-all"
          >
            <ListPlus className="w-4 h-4" />
            Add to Up Next Queue
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
