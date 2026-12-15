import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  Bell,
  CheckCircle2,
  FolderUp,
  Heart,
  LayoutGrid,
  List,
  Music2,
  Pin,
  Play,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { LIKED_SONGS_PLAYLIST } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { formatBytes } from '../utils/offlineStorage';
import { Playlist } from '../types/music';
import { SwipeableTrackRow } from '../components/SwipeableTrackRow';
import { AmbientOrbs, Pressable, Reveal, StaggerItem, StaggerRow } from '../components/Motion';

interface LibraryScreenProps {
  onOpenPlaylist: (playlistId: string) => void;
}

type LibraryFilter =
  | 'playlists'
  | 'songs'
  | 'local'
  | 'albums'
  | 'artists'
  | 'podcasts'
  | 'downloaded';
type SortMode = 'recent' | 'alpha' | 'added';

const CUSTOM_COLORS = ['#FF6B35', '#ea580c', '#0ea5e9', '#f59e0b', '#10b981', '#64748b'];

export const LibraryScreen: React.FC<LibraryScreenProps> = ({ onOpenPlaylist }) => {
  const [activeFilter, setActiveFilter] = useState<LibraryFilter | null>(null);
  const [isGrid, setIsGrid] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Create Playlist Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistColor, setNewPlaylistColor] = useState(CUSTOM_COLORS[0]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    likedTrackIds,
    localTracks,
    offlineTracks,
    offlineTotalBytes,
    customPlaylists,
    livePlaylists,
    liveCatalog,
    createCustomPlaylist,
    resolveTrack,
    setIsProfileOpen,
    privateSession,
    userProfile,
    dominantColor,
    playTrack,
    importLocalFiles,
  } = usePlayer();

  const filters: { id: LibraryFilter; label: string }[] = [
    { id: 'playlists', label: 'Playlists' },
    { id: 'songs', label: 'Songs' },
    { id: 'local', label: `Local Files${localTracks.length > 0 ? ` (${localTracks.length})` : ''}` },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
    { id: 'podcasts', label: 'Podcasts' },
    { id: 'downloaded', label: `Downloaded${offlineTracks.length > 0 ? ` (${offlineTracks.length})` : ''}` },
  ];

  const recentActivity = useMemo(
    () => [LIKED_SONGS_PLAYLIST, ...customPlaylists.slice(0, 2), ...livePlaylists.slice(0, 4)],
    [customPlaylists, livePlaylists]
  );

  const savedSongs = useMemo(() => {
    const liked = likedTrackIds
      .map((id) => resolveTrack(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    const list = liked.length > 0 ? liked : liveCatalog.slice(0, 10);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [likedTrackIds, resolveTrack, liveCatalog, searchQuery]);

  const libraryItems = useMemo(() => {
    const base = [LIKED_SONGS_PLAYLIST, ...customPlaylists, ...livePlaylists];

    const filtered = base.filter((item) => {
      if (activeFilter === 'downloaded' && !item.downloaded) return false;
      if (
        activeFilter &&
        activeFilter !== 'downloaded' &&
        activeFilter !== 'songs' &&
        activeFilter !== 'local' &&
        item.category !== activeFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortMode === 'alpha') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortMode === 'added') {
      return [...filtered].reverse();
    }
    return filtered;
  }, [activeFilter, searchQuery, sortMode, customPlaylists, livePlaylists]);

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === 'recent' ? 'alpha' : prev === 'alpha' ? 'added' : 'recent'
    );
  };

  const sortLabel =
    sortMode === 'recent'
      ? 'Recent activity'
      : sortMode === 'alpha'
        ? 'A to Z'
        : 'Recently added';

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPlaylistName.trim();
    if (!title) return;
    createCustomPlaylist(title, newPlaylistColor);
    setNewPlaylistName('');
    setShowCreateModal(false);
  };

  const handleQuickPlayItem = (e: React.MouseEvent, item: Playlist) => {
    e.stopPropagation();
    const ids = item.isLikedSongs ? likedTrackIds : item.trackIds;
    const tracks = ids
      .map((id) => resolveTrack(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    if (tracks.length > 0) {
      playTrack(tracks[0], item.title, tracks);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080b] pb-36 relative overflow-x-hidden">
      {/* Living ambient orbs that follow the playing song */}
      <AmbientOrbs color={dominantColor} />

      {/* Floating iOS Dock Top Navbar (Unified with Home & Explore) */}
      <header className="sticky top-0 z-40 px-3 pt-3 pb-2 space-y-2.5 pointer-events-none">
        <div className="relative pointer-events-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-3 -bottom-2 h-8 rounded-full bg-[#FF6B35]/15 blur-2xl"
          />
          <div className="relative h-[56px] px-2.5 rounded-full bg-[#16161a]/75 backdrop-blur-2xl border border-white/[0.16] shadow-[0_10px_30px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] flex justify-between items-center w-full">
            <div className="flex items-center gap-2.5 pl-0.5">
              <motion.button
                type="button"
                aria-label="Open profile and settings"
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsProfileOpen(true)}
                className="relative w-9 h-9 rounded-full shrink-0 ring-2 ring-white/20 hover:ring-[#FF6B35]/70 transition-all"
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
              <h1 className="text-[19px] font-extrabold text-white tracking-tight leading-none">
                Library
              </h1>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    importLocalFiles(e.target.files);
                    setActiveFilter('local');
                    e.target.value = '';
                  }
                }}
              />
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Import local audio files"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-full bg-white/[0.08] border border-white/[0.12] hover:bg-white/[0.15] text-[12px] font-semibold text-white flex items-center gap-1.5 transition-colors shrink-0"
                title="Import MP3 / WAV / FLAC"
              >
                <FolderUp className="w-3.5 h-3.5 text-[#FF6B35]" />
                <span>Import</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Search library"
                onClick={() => {
                  setShowSearch((prev) => !prev);
                  setSearchQuery('');
                }}
                className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-white/85 hover:text-white hover:bg-white/[0.15] flex items-center justify-center transition-colors shrink-0"
              >
                {showSearch ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowCreateModal(true)}
                className="h-9 px-3 rounded-full bg-[#FF6B35] text-white text-[12px] font-bold flex items-center gap-1 shadow-[0_3px_12px_rgba(255,107,53,0.4)] shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>New</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Optional Inline Library Search */}
        {showSearch && (
          <div className="pointer-events-auto flex items-center gap-2 bg-[#16161a]/80 backdrop-blur-2xl border border-white/[0.14] focus-within:border-[#FF6B35]/60 rounded-full px-3.5 py-2.5 shadow-lg transition-colors">
            <Search className="w-4 h-4 text-[#A0A0A0] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari di koleksi kamu..."
              className="w-full bg-transparent text-[14px] text-white placeholder:text-[#A0A0A0] focus:outline-none"
            />
          </div>
        )}

        {/* Floating Frosted Filter Chips */}
        <section
          aria-label="Library filters"
          className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pb-0.5"
        >
          {filters.map((chip) => {
            const isActive = activeFilter === chip.id;
            return (
              <motion.button
                key={chip.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setActiveFilter(isActive ? null : chip.id)}
                className={`shrink-0 h-8 px-3.5 rounded-full text-[12.5px] whitespace-nowrap backdrop-blur-xl transition-all ${
                  isActive
                    ? 'bg-white/[0.18] border border-white/[0.28] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_14px_rgba(0,0,0,0.35)]'
                    : 'bg-[#16161a]/70 border border-white/[0.12] text-white/75 font-medium hover:text-white hover:bg-white/[0.12]'
                }`}
              >
                {chip.label}
              </motion.button>
            );
          })}
        </section>
      </header>

      <main className="relative z-10 px-4 pt-4 space-y-6">
        {/* Cohesive Listening Summary Strip (Single Orange Accent System) */}
        {!activeFilter && !searchQuery && (
          <StaggerRow className="grid grid-cols-3 gap-2.5">
            <StaggerItem>
              <Pressable
                onClick={() => onOpenPlaylist('liked-songs')}
                className="w-full rounded-2xl bg-[#1C1C1E] border border-[#FF6B35]/30 p-3.5 text-left block shadow-md"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Heart className="w-4 h-4 text-[#FF6B35] fill-[#FF6B35]" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B35]">
                    Liked
                  </span>
                </div>
                <p className="text-[20px] font-extrabold text-white leading-none tabular-nums">
                  {likedTrackIds.length}
                </p>
                <p className="text-[11px] font-medium text-[#A0A0A0] mt-1">Favorites</p>
              </Pressable>
            </StaggerItem>
            <StaggerItem>
              <Pressable
                onClick={() => setActiveFilter('playlists')}
                className="w-full rounded-2xl bg-[#1C1C1E] border border-white/[0.07] p-3.5 text-left block shadow-md"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Music2 className="w-4 h-4 text-[#FF6B35]" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#A0A0A0]">
                    Mixes
                  </span>
                </div>
                <p className="text-[20px] font-extrabold text-white leading-none tabular-nums">
                  {customPlaylists.length + livePlaylists.length}
                </p>
                <p className="text-[11px] font-medium text-[#A0A0A0] mt-1">Playlists</p>
              </Pressable>
            </StaggerItem>
            <StaggerItem>
              <Pressable
                onClick={() => setActiveFilter('local')}
                className="w-full rounded-2xl bg-[#1C1C1E] border border-white/[0.07] p-3.5 text-left block shadow-md"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <FolderUp className="w-4 h-4 text-[#FF6B35]" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#A0A0A0]">
                    Device
                  </span>
                </div>
                <p className="text-[20px] font-extrabold text-white leading-none tabular-nums">
                  {localTracks.length}
                </p>
                <p className="text-[11px] font-medium text-[#A0A0A0] mt-1">Local MP3</p>
              </Pressable>
            </StaggerItem>
          </StaggerRow>
        )}

        {/* Recent Activity Shelf */}
        {!activeFilter && !searchQuery && (
          <section>
            <Reveal>
              <h2 className="text-[12px] uppercase tracking-wider text-[#A0A0A0] font-bold mb-3">
                Recent activity
              </h2>
            </Reveal>
            <StaggerRow className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
              {recentActivity.map((item) => {
                const isArtist = item.category === 'artists';
                return (
                  <StaggerItem key={`recent-${item.id}`} className="shrink-0">
                    <Pressable
                      onClick={() => onOpenPlaylist(item.id)}
                      className={`group w-24 block ${
                        isArtist ? 'flex flex-col items-center text-center' : 'text-left'
                      }`}
                    >
                      <div
                        className={`w-24 h-24 overflow-hidden bg-[#1C1C1E] shadow-md mb-1.5 ${
                          isArtist ? 'rounded-full' : 'rounded-xl'
                        }`}
                      >
                        {item.isLikedSongs ? (
                          <div className="gradient-pan w-full h-full bg-gradient-to-br from-[#FF6B35] via-[#ff9a62] to-[#c2410c] flex items-center justify-center">
                            <Heart className="w-8 h-8 text-white fill-white drop-shadow" />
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
                      <p className="text-[12.5px] font-semibold text-white truncate w-full">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#A0A0A0] truncate w-full">
                        {item.isLikedSongs ? `${likedTrackIds.length} tracks` : item.category}
                      </p>
                    </Pressable>
                  </StaggerItem>
                );
              })}
            </StaggerRow>
          </section>
        )}

        {/* Downloaded Offline Songs View */}
        {activeFilter === 'downloaded' ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-bold text-white">
                  Unduhan Offline ({offlineTracks.length})
                </h2>
                <p className="text-[12px] text-[#A0A0A0]">
                  {offlineTracks.length > 0
                    ? `Tersimpan permanen di perangkat • ${formatBytes(offlineTotalBytes)}`
                    : 'Unduh lagu Audius lewat ⋮ atau Import MP3 untuk putar tanpa internet'}
                </p>
              </div>
              {offlineTracks.length > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() =>
                    playTrack(offlineTracks[0], 'Unduhan Offline', offlineTracks)
                  }
                  className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#FF6B35] text-white text-[12px] font-bold shadow-[0_3px_12px_rgba(255,107,53,0.4)]"
                >
                  Putar Offline
                </motion.button>
              )}
            </div>

            {offlineTracks.length === 0 ? (
              <div className="rounded-2xl bg-[#141418] border border-dashed border-white/15 p-6 text-center space-y-3">
                <CheckCircle2 className="w-9 h-9 text-[#FF6B35] mx-auto" />
                <p className="text-[14px] font-bold text-white">Belum ada lagu offline</p>
                <p className="text-[12px] text-[#A0A0A0] max-w-[260px] mx-auto leading-relaxed">
                  Ketuk <strong className="text-white">⋮ → Unduh untuk Offline</strong> pada lagu Full Songs (Audius), atau import file MP3/WAV/FLAC milikmu.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF6B35] text-white text-[12.5px] font-bold active:scale-95 transition-transform"
                >
                  <FolderUp className="w-4 h-4" />
                  Import MP3 Offline
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#141418] border border-white/[0.06] p-1.5 space-y-1">
                {offlineTracks.map((track) => (
                  <SwipeableTrackRow
                    key={track.id}
                    track={track}
                    contextName="Unduhan Offline"
                    contextList={offlineTracks}
                  />
                ))}
              </div>
            )}
          </section>
        ) : activeFilter === 'local' ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-white">
                  Local Audio Files ({localTracks.length})
                </h2>
                <p className="text-[12px] text-[#aaaaaa]">
                  Play MP3, WAV, or FLAC with 5-Band EQ &amp; Ambient Mixer
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#030303] text-[12px] font-bold active:scale-95 transition-all shrink-0"
              >
                <FolderUp className="w-3.5 h-3.5" />
                Add files
              </button>
            </div>

            {localTracks.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-10 px-4 rounded-xl border border-dashed border-white/20 bg-[#121212] hover:bg-[#181818] flex flex-col items-center justify-center gap-2 text-center transition-colors"
              >
                <FolderUp className="w-8 h-8 text-[#FF6B35]" />
                <p className="text-[14px] font-bold text-white">Import songs from your device</p>
                <p className="text-[12px] text-[#aaaaaa] max-w-[240px]">
                  Supports .mp3, .wav, .flac, .m4a — routed straight through sona&apos;s audio engine
                </p>
              </button>
            ) : (
              <div className="space-y-0.5 -mx-1">
                {localTracks.map((track) => (
                  <SwipeableTrackRow
                    key={track.id}
                    track={track}
                    contextName="Local Files"
                    contextList={localTracks}
                  />
                ))}
              </div>
            )}
          </section>
        ) : activeFilter === 'songs' ? (
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[16px] font-bold text-white">
                Saved songs ({savedSongs.length})
              </h2>
              <button
                type="button"
                onClick={() => savedSongs[0] && playTrack(savedSongs[0], 'Saved Songs', savedSongs)}
                className="px-3 py-1 rounded-full border border-white/20 text-[12px] font-semibold text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                Play all
              </button>
            </div>
            <div className="space-y-0.5 -mx-1">
              {savedSongs.map((track) => (
                <SwipeableTrackRow
                  key={track.id}
                  track={track}
                  contextName="Saved Songs"
                  contextList={savedSongs}
                />
              ))}
            </div>
          </section>
        ) : (
          <section>
            {/* Sort & View Toggle Bar */}
            <div className="flex items-center justify-between pb-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={cycleSort}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.07] text-white hover:border-[#FF6B35]/40 transition-colors"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#FF6B35]" />
                <span className="text-[12.5px] font-semibold">{sortLabel}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Toggle grid or list view"
                onClick={() => setIsGrid((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/[0.07] text-[#CCCCCC] hover:text-white hover:border-white/20 flex items-center justify-center transition-colors"
              >
                {isGrid ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
              </motion.button>
            </div>

            {/* Library Items List / Grid */}
            {libraryItems.length === 0 ? (
              <div className="rounded-2xl bg-[#141418] border border-white/[0.06] text-center text-[#A0A0A0] text-[14px] py-12">
                No items match this filter.
              </div>
            ) : (
              <div
                className={
                  isGrid
                    ? 'grid grid-cols-2 gap-3.5'
                    : 'rounded-2xl bg-[#141418] border border-white/[0.06] p-2 divide-y divide-white/[0.04] shadow-lg'
                }
              >
                {libraryItems.map((item, idx) => {
                  const isArtist = item.category === 'artists';
                  const isCustom = item.id.startsWith('custom-');
                  const subtitle = item.isLikedSongs
                    ? `Playlist • ${likedTrackIds.length} songs`
                    : item.subtitle;

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.035, 0.3), duration: 0.25 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onOpenPlaylist(item.id)}
                      className={`group flex transition-colors cursor-pointer ${
                        isGrid
                          ? 'flex-col items-start gap-2.5 p-2.5 rounded-2xl bg-[#141418] border border-white/[0.06] hover:border-white/[0.14] shadow-md'
                          : 'flex-row items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/[0.04]'
                      }`}
                    >
                      <div
                        className={`flex min-w-0 ${
                          isGrid
                            ? 'flex-col items-start gap-2 w-full'
                            : 'flex-row items-center gap-3 flex-1'
                        }`}
                      >
                        {/* Artwork */}
                        {item.isLikedSongs ? (
                          <div
                            className={`${
                              isGrid ? 'w-full aspect-square' : 'w-14 h-14'
                            } gradient-pan rounded-xl bg-gradient-to-br from-[#FF6B35] via-[#ff9a62] to-[#c2410c] flex items-center justify-center shrink-0 shadow-md`}
                          >
                            <Heart
                              className={`${
                                isGrid ? 'w-10 h-10' : 'w-6 h-6'
                              } text-white fill-white drop-shadow`}
                            />
                          </div>
                        ) : item.id === 'new-episodes' ? (
                          <div
                            className={`${
                              isGrid ? 'w-full aspect-square' : 'w-14 h-14'
                            } rounded-xl bg-[#212121] flex items-center justify-center shrink-0`}
                          >
                            <Bell
                              className={`${
                                isGrid ? 'w-10 h-10' : 'w-6 h-6'
                              } text-white`}
                            />
                          </div>
                        ) : isCustom ? (
                          <div
                            style={{ backgroundColor: item.dominantColor }}
                            className={`${
                              isGrid ? 'w-full aspect-square' : 'w-14 h-14'
                            } rounded-xl flex items-center justify-center shrink-0 shadow-md`}
                          >
                            <Music2
                              className={`${isGrid ? 'w-10 h-10' : 'w-6 h-6'} text-white`}
                            />
                          </div>
                        ) : (
                          <div
                            className={`${isGrid ? 'w-full aspect-square' : 'w-14 h-14'} ${
                              isArtist ? 'rounded-full' : 'rounded-xl'
                            } overflow-hidden shrink-0 bg-[#1C1C1E] shadow-md`}
                          >
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              loading="lazy"
                              className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ${
                                item.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                              }`}
                            />
                          </div>
                        )}

                        {/* Meta */}
                        <div className="flex flex-col min-w-0 flex-1 w-full">
                          <span className="text-[14.5px] font-bold text-white truncate">
                            {item.title}
                          </span>
                          <div className="flex items-center gap-1.5 text-[#A0A0A0] mt-0.5">
                            {item.pinned && (
                              <Pin className="w-3 h-3 text-[#FF6B35] fill-[#FF6B35] rotate-45 shrink-0" />
                            )}
                            {item.downloaded && !item.pinned && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6B35] shrink-0" />
                            )}
                            <span className="text-[12px] truncate">{subtitle}</span>
                          </div>
                        </div>
                      </div>

                      {/* Quick Play Button (List view only) */}
                      {!isGrid && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          aria-label={`Play ${item.title}`}
                          onClick={(e) => handleQuickPlayItem(e, item)}
                          className="w-9 h-9 rounded-full bg-white/[0.08] group-hover:bg-[#FF6B35] text-white flex items-center justify-center shrink-0 transition-colors shadow-sm"
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </motion.button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Create New Playlist Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-5"
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreatePlaylist}
              className="w-full max-w-sm rounded-2xl bg-[#181818] border border-white/10 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-white">New playlist</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 text-[#aaaaaa] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <input
                type="text"
                autoFocus
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="Playlist title"
                className="w-full bg-[#212121] text-white placeholder:text-[#aaaaaa] rounded-lg px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-1 focus:ring-white/40"
              />

              <div>
                <p className="text-[12px] text-[#aaaaaa] mb-2">Cover accent</p>
                <div className="flex items-center gap-2.5">
                  {CUSTOM_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewPlaylistColor(color)}
                      style={{ backgroundColor: color }}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        newPlaylistColor === color
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#181818]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#aaaaaa] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newPlaylistName.trim()}
                  className="px-5 py-2 rounded-full bg-white text-[#030303] text-[13px] font-bold disabled:opacity-40 active:scale-95 transition-all"
                >
                  Create
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
