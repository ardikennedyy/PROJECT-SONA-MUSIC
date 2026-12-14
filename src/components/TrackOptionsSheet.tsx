import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Ban,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Disc3,
  Download,
  EyeOff,
  Heart,
  ListPlus,
  ListStart,
  Loader2,
  Pin,
  Radio,
  Share2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

interface TrackOptionsSheetProps {
  onOpenArtist: (artistName: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
}

export const TrackOptionsSheet: React.FC<TrackOptionsSheetProps> = ({
  onOpenArtist,
  onOpenPlaylist,
}) => {
  const {
    optionsTrack,
    closeTrackOptions,
    playTrack,
    playTrackNext,
    addToQueue,
    toggleLike,
    isLiked,
    openSaveToPlaylist,
    setIsNowPlayingOpen,
    setIsLyricsCardOpen,
    liveCatalog,
    livePlaylists,
    downloadingTrackIds,
    isTrackDownloaded,
    downloadTrackOffline,
    removeOfflineTrack,
    showToast,
  } = usePlayer();

  const [showCredits, setShowCredits] = useState(false);

  if (!optionsTrack) return null;

  const liked = isLiked(optionsTrack.id);
  const downloaded = isTrackDownloaded(optionsTrack.id);
  const isDownloading = downloadingTrackIds.includes(optionsTrack.id);

  const handleClose = () => {
    setShowCredits(false);
    closeTrackOptions();
  };

  const handleStartMix = () => {
    const similar = liveCatalog.filter(
      (t) => t.id !== optionsTrack.id && t.genre === optionsTrack.genre
    );
    const mixList = [
      optionsTrack,
      ...similar,
      ...liveCatalog
        .filter((t) => t.id !== optionsTrack.id && t.genre !== optionsTrack.genre)
        .slice(0, 6),
    ];
    playTrack(optionsTrack, `Mix • ${optionsTrack.title}`, mixList);
    showToast(`Memulai mix dari "${optionsTrack.title}"`);
    handleClose();
  };

  const handleOpenAlbum = () => {
    const matched =
      livePlaylists.find((p) => p.title.toLowerCase() === optionsTrack.album.toLowerCase()) ||
      livePlaylists.find((p) => p.trackIds.includes(optionsTrack.id) && !p.isLikedSongs) ||
      livePlaylists[0];

    handleClose();
    if (matched) onOpenPlaylist(matched.id);
  };

  const handleShare = () => {
    const shareText = `Dengarkan "${optionsTrack.title}" oleh ${optionsTrack.artist} di sona!`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    handleClose();
    playTrack(optionsTrack);
    setIsLyricsCardOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={handleClose}
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-[2px] flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 36 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] flex flex-col rounded-t-[24px] bg-[#121214] border-t border-white/[0.08] text-white shadow-2xl overflow-hidden"
      >
        {/* Top Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {showCredits ? (
          /* ================= VIEW KREDIT LAGU ================= */
          <div className="px-5 pt-2 pb-[calc(24px+env(safe-area-inset-bottom,0px))] space-y-5 overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCredits(false)}
                  className="w-9 h-9 rounded-full bg-[#1C1C1E] hover:bg-[#2A2A2E] flex items-center justify-center active:scale-95 transition-all"
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <h3 className="text-[17px] font-bold text-white">Kredit lagu</h3>
              </div>
              <button
                type="button"
                aria-label="Tutup"
                onClick={handleClose}
                className="w-9 h-9 rounded-full bg-[#1C1C1E] hover:bg-[#2A2A2E] flex items-center justify-center text-[#A0A0A0] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#1C1C1E] border border-white/[0.06]">
              <img
                src={optionsTrack.coverUrl}
                alt={optionsTrack.title}
                className="w-14 h-14 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-white truncate">{optionsTrack.title}</p>
                <p className="text-[13px] text-[#A0A0A0] truncate mt-0.5">{optionsTrack.album}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05]">
              <div className="p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">Dibawakan oleh</p>
                <p className="text-[14px] font-semibold text-white mt-0.5">{optionsTrack.artist}</p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">
                  Ditulis &amp; Diproduksi
                </p>
                <p className="text-[14px] font-semibold text-white mt-0.5">
                  {optionsTrack.artist}, sona Studio Collective
                </p>
              </div>
              <div className="grid grid-cols-2 divide-x divide-white/[0.05]">
                <div className="p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">Genre</p>
                  <p className="text-[14px] font-semibold text-[#FF6B35] mt-0.5">
                    {optionsTrack.genre}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A0A0A0]">Sumber</p>
                  <p className="text-[14px] font-semibold text-white mt-0.5">
                    {optionsTrack.isLocal
                      ? 'File Lokal'
                      : optionsTrack.isOnline
                        ? 'Global Catalog'
                        : 'sona Hi-Fi'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= ORIGINAL SONA TRACK SHEET ================= */
          <>
            {/* Compact Cover-Art Header */}
            <div className="flex items-center justify-between gap-3 px-4 pt-2 pb-3.5 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <img
                  src={optionsTrack.coverUrl}
                  alt={optionsTrack.title}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#1C1C1E] ring-1 ring-white/10"
                />
                <div className="min-w-0">
                  <h3 className="text-[16px] font-bold text-white truncate leading-snug">
                    {optionsTrack.title}
                  </h3>
                  <p className="text-[12px] text-[#A0A0A0] truncate mt-0.5">
                    {optionsTrack.artist} • <span className="text-[#FF6B35]">{optionsTrack.genre}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  aria-label="Sukai lagu"
                  onClick={() => toggleLike(optionsTrack.id, optionsTrack)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-200 ${
                    liked
                      ? 'bg-[#FF6B35]/20 text-[#FF6B35]'
                      : 'bg-[#1C1C1E] text-[#A0A0A0] hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                </motion.button>
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={handleClose}
                  className="w-9 h-9 rounded-full bg-[#1C1C1E] text-[#A0A0A0] hover:text-white flex items-center justify-center active:scale-95 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Grouped Body */}
            <div className="overflow-y-auto no-scrollbar px-4 space-y-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))]">
              {/* Primary Action Pills Strip (Orange Accent + Clean Pills) */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTrackNext(optionsTrack);
                    handleClose();
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-[#FF6B35] text-white font-semibold active:scale-95 transition-transform shadow-[0_4px_14px_rgba(255,107,53,0.3)]"
                >
                  <ListStart className="w-5 h-5" />
                  <span className="text-[11.5px] leading-tight text-center">Putar berikutnya</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const target = optionsTrack;
                    handleClose();
                    openSaveToPlaylist(target);
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-[#1C1C1E] hover:bg-[#252528] border border-white/[0.06] text-white font-semibold active:scale-95 transition-all"
                >
                  <ListPlus className="w-5 h-5 text-[#FF6B35]" />
                  <span className="text-[11.5px] leading-tight text-center">Simpan playlist</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-[#1C1C1E] hover:bg-[#252528] border border-white/[0.06] text-white font-semibold active:scale-95 transition-all"
                >
                  <Share2 className="w-5 h-5 text-[#FF6B35]" />
                  <span className="text-[11.5px] leading-tight text-center">Bagikan</span>
                </button>
              </div>

              {/* Group 1: Pemutaran & Koleksi */}
              <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                {/* Offline Download / Remove Button */}
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={async () => {
                    if (downloaded) {
                      await removeOfflineTrack(optionsTrack.id);
                    } else {
                      await downloadTrackOffline(optionsTrack);
                    }
                    handleClose();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left disabled:opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#FF6B35]/15 text-[#FF6B35] flex items-center justify-center shrink-0">
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : downloaded ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </span>
                    <div>
                      <p className="text-[14px] font-medium text-white">
                        {isDownloading
                          ? 'Mengunduh untuk offline...'
                          : downloaded
                            ? 'Tersimpan Offline (Hapus)'
                            : 'Unduh untuk Offline'}
                      </p>
                      <p className="text-[11px] text-[#A0A0A0]">
                        {downloaded
                          ? 'Bisa diputar tanpa internet'
                          : optionsTrack.youtubeVideoId
                            ? 'Streaming online (aturan YouTube)'
                            : 'Simpan permanen di perangkat'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666666]" />
                </button>

                <button
                  type="button"
                  onClick={handleStartMix}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#FF6B35]/15 text-[#FF6B35] flex items-center justify-center shrink-0">
                      <Radio className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">Mulai mix lagu ini</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666666]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addToQueue(optionsTrack);
                    handleClose();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <ListPlus className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">Tambahkan ke antrean</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleLike(optionsTrack.id, optionsTrack);
                    handleClose();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <Bookmark
                        className={`w-4 h-4 ${liked ? 'fill-[#FF6B35] text-[#FF6B35]' : ''}`}
                      />
                    </span>
                    <span className="text-[14px] font-medium text-white">
                      {liked ? 'Hapus dari koleksi' : 'Simpan ke koleksi'}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    showToast(`"${optionsTrack.title}" disematkan ke Pintasan cepat`);
                    handleClose();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <Pin className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">
                      Sematkan ke Pintasan cepat
                    </span>
                  </div>
                </button>
              </div>

              {/* Group 2: Navigasi & Detail */}
              <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    const artist = optionsTrack.artist;
                    handleClose();
                    setIsNowPlayingOpen(false);
                    onOpenArtist(artist);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <UserRound className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">Buka halaman artis</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666666]" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenAlbum}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <Disc3 className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">Buka album</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666666]" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowCredits(true)}
                  className="w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-white/90 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-medium text-white">Lihat kredit lagu</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666666]" />
                </button>
              </div>

              {/* Compact Bottom Row: Feedback / Hide */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    showToast('Kami akan mengurangi rekomendasi serupa');
                    handleClose();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1C1C1E] hover:bg-[#252528] text-[12px] font-medium text-[#A0A0A0] hover:text-white active:scale-95 transition-all"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Tidak tertarik
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Rekomendasi ${optionsTrack.artist} disembunyikan`);
                    handleClose();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1C1C1E] hover:bg-[#252528] text-[12px] font-medium text-[#A0A0A0] hover:text-white active:scale-95 transition-all"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Sembunyikan artis
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
};
