import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownCircle,
  ArrowLeft,
  Bell,
  Edit3,
  Heart,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { LIKED_SONGS_PLAYLIST } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { extractDominantColor, hexToRgba } from '../utils/colorExtractor';
import { SwipeableTrackRow } from '../components/SwipeableTrackRow';
import { AmbientOrbs } from '../components/Motion';

interface PlaylistDetailScreenProps {
  playlistId: string;
  onBack: () => void;
}

export const PlaylistDetailScreen: React.FC<PlaylistDetailScreenProps> = ({
  playlistId,
  onBack,
}) => {
  const {
    currentTrack,
    isPlaying,
    likedTrackIds,
    isSmartShuffle,
    togglePlay,
    playTrack,
    toggleSmartShuffle,
    resolvePlaylist,
    resolveTrack,
    livePlaylists,
    renameCustomPlaylist,
    deleteCustomPlaylist,
    showToast,
  } = usePlayer();

  const playlist = useMemo(
    () => resolvePlaylist(playlistId) ?? livePlaylists[0] ?? LIKED_SONGS_PLAYLIST,
    [playlistId, resolvePlaylist, livePlaylists]
  );

  const isCustom = playlist.id.startsWith('custom-');

  const tracks = useMemo(() => {
    if (playlist.isLikedSongs) {
      return likedTrackIds
        .map((id) => resolveTrack(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));
    }
    return playlist.trackIds
      .map((id) => resolveTrack(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [playlist, likedTrackIds, resolveTrack]);

  const [headerColor, setHeaderColor] = useState(playlist.dominantColor);
  const [scrollY, setScrollY] = useState(0);
  const [downloaded, setDownloaded] = useState(Boolean(playlist.downloaded));
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameDraft, setRenameDraft] = useState(playlist.title);

  // Dynamic Color Extraction for the playlist cover
  useEffect(() => {
    let active = true;
    setHeaderColor(playlist.dominantColor);
    if (playlist.coverUrl) {
      extractDominantColor(playlist.coverUrl, playlist.dominantColor).then((hex) => {
        if (active) setHeaderColor(hex);
      });
    }
    return () => {
      active = false;
    };
  }, [playlist.coverUrl, playlist.dominantColor]);

  // Track window scroll for collapsing cover & sticky frosted glass header
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [playlistId]);

  const collapseProgress = Math.min(1, scrollY / 220);
  const coverScale = 1 - collapseProgress * 0.42;
  const coverOpacity = Math.max(0, 1 - collapseProgress * 1.15);
  const showStickyBar = scrollY > 195;
  const showStickyPlay = scrollY > 335;

  const isPlayingThisPlaylist =
    isPlaying && tracks.some((t) => t.id === currentTrack.id);

  const handleMainPlay = () => {
    if (tracks.length === 0) {
      showToast('No songs in this playlist yet');
      return;
    }
    if (isPlayingThisPlaylist) {
      togglePlay();
    } else {
      const startTrack = isSmartShuffle
        ? tracks[Math.floor(Math.random() * tracks.length)]
        : tracks[0];
      playTrack(startTrack, playlist.title, tracks);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080b] pb-40 relative overflow-x-hidden">
      {/* Living ambient orbs matching playlist color */}
      <AmbientOrbs color={headerColor} />

      {/* Floating iOS Dock Top Header */}
      <header className="fixed top-0 left-0 right-0 max-w-md mx-auto z-30 px-3 pt-3 pointer-events-none">
        <div
          className={`pointer-events-auto h-[54px] px-2 rounded-full backdrop-blur-2xl border flex items-center justify-between transition-all duration-300 ${
            showStickyBar
              ? 'bg-[#16161a]/80 border-white/[0.18] shadow-[0_10px_30px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.2)]'
              : 'bg-[#16161a]/50 border-white/[0.12] shadow-[0_8px_24px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.14)]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label="Go back"
              onClick={onBack}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white bg-white/[0.1] border border-white/[0.14] hover:bg-white/[0.18] transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </motion.button>
            <span
              className={`text-[15px] text-white font-bold truncate transition-all duration-200 ${
                showStickyBar ? 'opacity-100 translate-y-0' : 'opacity-80'
              }`}
            >
              {playlist.title}
            </span>
          </div>

          {/* Sticky Floating Play Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label={isPlayingThisPlaylist ? 'Pause playlist' : 'Play playlist'}
            onClick={handleMainPlay}
            className={`w-9 h-9 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(255,107,53,0.45)] transition-all duration-200 shrink-0 ${
              showStickyPlay
                ? 'opacity-100 scale-100'
                : 'opacity-0 scale-75 pointer-events-none'
            }`}
          >
            {isPlayingThisPlaylist ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </motion.button>
        </div>
      </header>

      {/* Dynamic Adaptive Blurred Cover Backdrop */}
      <div className="relative pt-16 pb-6 px-4 overflow-hidden">
        {playlist.coverUrl && !playlist.isLikedSongs && !isCustom && (
          <img
            src={playlist.coverUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-3xl opacity-35 scale-125"
          />
        )}
        <div
          style={{
            background: `linear-gradient(180deg, ${hexToRgba(headerColor, 0.72)} 0%, ${hexToRgba(
              headerColor,
              0.28
            )} 55%, #08080b 100%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-colors duration-700"
        />

        {/* Centered Large Square Playlist Cover with Smooth Collapse */}
        <div className="relative z-10 flex justify-center mb-5">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            style={{
              transform: `scale(${coverScale}) translateY(${collapseProgress * 18}px)`,
              opacity: coverOpacity,
              boxShadow: `0 24px 60px ${hexToRgba(headerColor, 0.65)}, 0 0 0 1px rgba(255,255,255,0.12)`,
            }}
            className={`w-56 h-56 overflow-hidden bg-[#181818] will-change-transform ${
              playlist.category === 'artists' ? 'rounded-full' : 'rounded-2xl'
            }`}
          >
            {playlist.isLikedSongs ? (
              <div className="gradient-pan w-full h-full bg-gradient-to-br from-[#FF6B35] via-[#ff9a62] to-[#c2410c] flex items-center justify-center">
                <Heart className="w-24 h-24 text-white fill-white drop-shadow-lg" />
              </div>
            ) : isCustom ? (
              <div
                style={{ backgroundColor: playlist.dominantColor }}
                className="w-full h-full flex items-center justify-center"
              >
                <Music2 className="w-24 h-24 text-white" />
              </div>
            ) : playlist.coverUrl ? (
              <img
                src={playlist.coverUrl}
                alt={playlist.title}
                className={`w-full h-full object-cover ${
                  playlist.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                }`}
              />
            ) : (
              <div className="w-full h-full bg-[#1C1C1E] flex items-center justify-center">
                <Bell className="w-20 h-20 text-[#FF6B35]" />
              </div>
            )}
          </motion.div>
        </div>

        {/* Playlist Title & Metadata */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.35 }}
          className="relative z-10 text-center space-y-2 px-2"
        >
          <h1 className="text-[26px] font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
            {playlist.title}
          </h1>
          <div className="flex items-center justify-center flex-wrap gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/[0.08] text-[12px] font-semibold text-white/90">
              <img
                src={playlist.creatorAvatar}
                alt={playlist.creator}
                className="w-4 h-4 rounded-full object-cover bg-[#212121]"
              />
              {playlist.creator}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[11.5px] font-bold text-[#FF6B35]">
              {tracks.length} Full Songs • {playlist.durationLabel}
            </span>
          </div>
          <p className="text-[12.5px] text-white/70 leading-relaxed line-clamp-2 max-w-xs mx-auto pt-0.5">
            {playlist.description}
          </p>
        </motion.div>

        {/* Action Controls Row */}
        <div className="relative z-10 flex items-center justify-center gap-3.5 mt-5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label="Download playlist"
            onClick={() => {
              setDownloaded((prev) => !prev);
              showToast(downloaded ? 'Dihapus dari Unduhan' : 'Disimpan untuk offline');
            }}
            className={`w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 flex items-center justify-center transition-colors ${
              downloaded ? 'text-[#FF6B35] border-[#FF6B35]/40' : 'text-white/85'
            }`}
          >
            <ArrowDownCircle className="w-5 h-5" />
          </motion.button>

          {isCustom ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              aria-label="Rename playlist"
              onClick={() => {
                setRenameDraft(playlist.title);
                setShowRenameModal(true);
              }}
              className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 text-white/85 flex items-center justify-center transition-colors"
            >
              <Edit3 className="w-5 h-5" />
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              aria-label="Share playlist"
              onClick={() => showToast('Link playlist disalin')}
              className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 text-white/85 flex items-center justify-center transition-colors"
            >
              <UserPlus className="w-5 h-5" />
            </motion.button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            aria-label={isPlayingThisPlaylist ? 'Pause playlist' : 'Play playlist'}
            onClick={handleMainPlay}
            className={`w-15 h-15 w-[60px] h-[60px] rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_8px_26px_rgba(255,107,53,0.5)] ${
              isPlayingThisPlaylist ? 'play-glow-pulse' : ''
            }`}
          >
            {isPlayingThisPlaylist ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current ml-0.5" />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label="Aura Mix Shuffle"
            onClick={toggleSmartShuffle}
            className={`relative w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border hover:bg-white/20 flex items-center justify-center transition-colors ${
              isSmartShuffle ? 'text-[#FF6B35] border-[#FF6B35]/50' : 'text-white/85 border-white/10'
            }`}
          >
            <Shuffle className="w-5 h-5" />
            {isSmartShuffle && (
              <Sparkles className="w-3 h-3 text-[#FF6B35] fill-[#FF6B35] absolute top-1.5 right-1.5" />
            )}
          </motion.button>

          {isCustom ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              aria-label="Delete playlist"
              onClick={() => {
                deleteCustomPlaylist(playlist.id);
                onBack();
              }}
              className="w-11 h-11 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 hover:bg-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-5 h-5" />
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              aria-label="More options"
              onClick={() => showToast('Tips: Ketuk ⋮ di lagu mana pun untuk simpan ke playlist')}
              className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 text-white/85 flex items-center justify-center transition-colors"
            >
              <MoreVertical className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Section Header */}
      <div className="relative z-10 px-4 pb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#A0A0A0]">
          Daftar Lagu ({tracks.length})
        </span>
        <span className="text-[11px] font-semibold text-[#FF6B35]/85">
          Geser kanan → Antrean
        </span>
      </div>

      {/* Elevated Tracklist Container with Staggered Reveal */}
      <main className="relative z-10 px-3">
        {tracks.length === 0 ? (
          <div className="rounded-2xl bg-[#141418] border border-white/[0.06] py-12 px-6 text-center text-[#A0A0A0] text-[13.5px]">
            {isCustom
              ? 'Ketuk ⋮ pada lagu mana pun untuk menambahkannya ke playlist ini.'
              : 'Ketuk ikon hati pada lagu favoritmu untuk mengisi koleksi ini.'}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#121216]/90 border border-white/[0.06] p-1.5 space-y-1 shadow-xl">
            {tracks.map((track, idx) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.035, 0.35), duration: 0.28 }}
              >
                <SwipeableTrackRow
                  track={track}
                  contextName={playlist.title}
                  contextList={tracks}
                />
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Smooth Rename Playlist Modal */}
      <AnimatePresence>
        {showRenameModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowRenameModal(false)}
            className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-5"
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                if (renameDraft.trim()) {
                  renameCustomPlaylist(playlist.id, renameDraft);
                  setShowRenameModal(false);
                }
              }}
              className="w-full max-w-sm rounded-2xl bg-[#181818] border border-white/10 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-white">Rename playlist</h3>
                <button
                  type="button"
                  onClick={() => setShowRenameModal(false)}
                  className="p-1 text-[#aaaaaa] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <input
                type="text"
                autoFocus
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                placeholder="Playlist title"
                className="w-full bg-[#212121] text-white placeholder:text-[#aaaaaa] rounded-lg px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-1 focus:ring-white/40"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRenameModal(false)}
                  className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#aaaaaa] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!renameDraft.trim()}
                  className="px-5 py-2 rounded-full bg-white text-[#030303] text-[13px] font-bold disabled:opacity-40 active:scale-95 transition-all"
                >
                  Save
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
