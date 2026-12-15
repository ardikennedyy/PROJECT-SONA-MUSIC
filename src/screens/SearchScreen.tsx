import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpLeft,
  Clock,
  Flame,
  Globe,
  Loader2,
  Mic2,
  Minus,
  Play,
  Search,
  Smile,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { motion } from 'framer-motion';
import { AmbientOrbs } from '../components/Motion';
import { Track } from '../types/music';
import {
  fetchMoodFeed,
  getSavedYouTubeApiKey,
  saveYouTubeApiKey,
  searchAudiusFullSongs,
  searchYouTubeFullSongs,
} from '../utils/musicApi';
import { SwipeableTrackRow } from '../components/SwipeableTrackRow';
import { EqualizerBars } from '../components/EqualizerBars';

interface SearchScreenProps {
  onOpenPlaylist: (playlistId: string) => void;
}

const MOOD_GENRE_TILES = [
  { id: 'mg-1', label: 'Indo Hits', color: '#FF6B35', genre: 'indo-hits' },
  { id: 'mg-2', label: 'Pop Hits', color: '#ea580c', genre: 'pop' },
  { id: 'mg-3', label: 'Chill & R&B', color: '#0284c7', genre: 'chill' },
  { id: 'mg-4', label: 'Indie & Alt', color: '#d97706', genre: 'indie' },
  { id: 'mg-5', label: 'K-Pop', color: '#db2777', genre: 'kpop' },
  { id: 'mg-6', label: 'Lo-Fi Beats', color: '#7c3aed', genre: 'lo-fi' },
  { id: 'mg-7', label: 'Electronic', color: '#0d9488', genre: 'electronic' },
  { id: 'mg-8', label: 'Rock & Classic', color: '#dc2626', genre: 'rock' },
  { id: 'mg-9', label: 'Dangdut & Koplo', color: '#ea580c', genre: 'dangdut' },
  { id: 'mg-10', label: 'Anime & J-Pop', color: '#e11d48', genre: 'anime' },
  { id: 'mg-11', label: 'Hip-Hop & Rap', color: '#2563eb', genre: 'hiphop' },
  { id: 'mg-12', label: 'Jazz & Acoustic', color: '#059669', genre: 'jazz' },
];

const CHART_PLAYS = [
  '148M plays',
  '112M plays',
  '96M plays',
  '84M plays',
  '71M plays',
  '63M plays',
  '54M plays',
  '48M plays',
];
const SUGGESTED_SEARCHES = ['Tulus', 'Bernadya', 'Bruno Mars', 'Billie Eilish', 'Dewa 19', 'Coldplay'];
const SEARCH_HISTORY_KEY = 'sona_search_history_v1';

type SearchHistoryEntry =
  | { id: string; kind: 'query'; query: string }
  | { id: string; kind: 'track'; track: Track };

function loadSearchHistory(): SearchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SearchHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function formatDur(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({ onOpenPlaylist }) => {
  const [query, setQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() =>
    loadSearchHistory()
  );
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [showAllMoods, setShowAllMoods] = useState(false);
  const [ytTracks, setYtTracks] = useState<Track[]>([]);
  const [ytNextPageToken, setYtNextPageToken] = useState<string | undefined>(undefined);
  const [isLoadingMoreYt, setIsLoadingMoreYt] = useState(false);
  const [audiusTracks, setAudiusTracks] = useState<Track[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [hasYtKey, setHasYtKey] = useState(() => Boolean(getSavedYouTubeApiKey()));
  const [ytKeyDraft, setYtKeyDraft] = useState(() => getSavedYouTubeApiKey());
  const [showYtKeyBox, setShowYtKeyBox] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(searchHistory.slice(0, 15)));
    } catch {
      // Ignore quota errors
    }
  }, [searchHistory]);

  const recordQueryHistory = useCallback((rawTerm: string) => {
    const clean = rawTerm.trim();
    if (clean.length < 2) return;
    setSearchHistory((prev) => {
      const id = `q:${clean.toLowerCase()}`;
      const filtered = prev.filter((item) => item.id !== id);
      const entry: SearchHistoryEntry = { id, kind: 'query', query: clean };
      return [entry, ...filtered].slice(0, 15);
    });
  }, []);

  const recordTrackHistory = useCallback((track: Track, currentQuery?: string) => {
    setSearchHistory((prev) => {
      let next: SearchHistoryEntry[] = prev.filter((item) => item.id !== `t:${track.id}`);
      next = [{ id: `t:${track.id}`, kind: 'track', track }, ...next];
      const cleanQ = currentQuery?.trim();
      if (cleanQ && cleanQ.length >= 2) {
        const qId = `q:${cleanQ.toLowerCase()}`;
        next = next.filter((item) => item.id !== qId);
        next.splice(1, 0, { id: qId, kind: 'query', query: cleanQ });
      }
      return next.slice(0, 15);
    });
  }, []);

  const removeHistoryItem = useCallback((id: string) => {
    setSearchHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAllHistory = useCallback(() => {
    setSearchHistory([]);
  }, []);

  const {
    currentTrack,
    isPlaying,
    setIsProfileOpen,
    privateSession,
    userProfile,
    playTrack,
    setIsNowPlayingOpen,
    showToast,
    dominantColor,
    liveFeeds,
    livePlaylists,
    customPlaylists,
  } = usePlayer();

  // Load real live full-length songs when a Mood / Genre tile is tapped
  useEffect(() => {
    if (!selectedGenre) return;
    let mounted = true;
    setIsSearchingOnline(true);
    fetchMoodFeed(selectedGenre)
      .then((tracks) => {
        if (mounted) {
          setYtTracks(tracks.filter((t) => Boolean(t.youtubeVideoId)));
          setAudiusTracks(tracks.filter((t) => !t.youtubeVideoId));
          setIsSearchingOnline(false);
        }
      })
      .catch(() => {
        if (mounted) setIsSearchingOnline(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedGenre]);

  // Debounced DUAL 100% FULL-LENGTH search: YouTube Music + Audius Open Catalog
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      if (!selectedGenre) {
        setYtTracks([]);
        setAudiusTracks([]);
      }
      setIsSearchingOnline(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingOnline(true);

    const timer = window.setTimeout(() => {
      Promise.allSettled([
        searchYouTubeFullSongs(q, controller.signal, 20),
        searchAudiusFullSongs(q, controller.signal, 14),
      ]).then(([ytRes, audiusRes]) => {
        if (controller.signal.aborted) return;
        if (ytRes.status === 'fulfilled') {
          setYtTracks(ytRes.value.tracks);
          setYtNextPageToken(ytRes.value.nextPageToken);
          setHasYtKey(ytRes.value.hasApiKey);
          if (ytRes.value.error) showToast(ytRes.value.error);
        } else {
          setYtTracks([]);
          setYtNextPageToken(undefined);
        }
        setAudiusTracks(audiusRes.status === 'fulfilled' ? audiusRes.value : []);
        setIsSearchingOnline(false);
      });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedGenre, hasYtKey, showToast]);

  const isSearching = query.trim().length > 0 || selectedGenre !== null;

  const filteredTracks = useMemo<Track[]>(() => [], []);

  const filteredPlaylists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && !selectedGenre) return [];
    return [...customPlaylists, ...livePlaylists].filter((p) => {
      if (p.isLikedSongs) return false;
      const target = `${p.title} ${p.subtitle} ${p.description}`.toLowerCase();
      if (q && target.includes(q)) return true;
      if (selectedGenre && target.includes(selectedGenre.toLowerCase())) return true;
      return false;
    }).slice(0, 6);
  }, [query, selectedGenre, customPlaylists, livePlaylists]);

  const newReleases = useMemo(() => livePlaylists, [livePlaylists]);

  const chartTracks = useMemo(
    () => liveFeeds.trendingFull.slice(0, 8),
    [liveFeeds.trendingFull]
  );
  const featuredClips = useMemo(
    () => (liveFeeds.globalPop.length > 0 ? liveFeeds.globalPop : liveFeeds.indoHits),
    [liveFeeds.globalPop, liveFeeds.indoHits]
  );
  const visibleMoods = showAllMoods ? MOOD_GENRE_TILES : MOOD_GENRE_TILES.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#08080b] pb-36 relative overflow-x-hidden">
      {/* Living ambient orbs that follow the playing song */}
      <AmbientOrbs color={dominantColor} />

      {/* Floating iOS Dock Top Navbar + Search Pill (Unified with Home & Library) */}
      <header className="sticky top-0 z-30 px-3 pt-3 pb-2 space-y-2.5 pointer-events-none">
        <div className="relative pointer-events-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-3 -bottom-2 h-8 rounded-full bg-[#FF6B35]/15 blur-2xl"
          />
          <div className="relative h-[56px] px-2.5 rounded-full bg-[#16161a]/75 backdrop-blur-2xl border border-white/[0.16] shadow-[0_10px_30px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-between">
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
              <h1 className="text-[19px] font-extrabold text-white tracking-tight leading-none">
                Explore
              </h1>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/[0.1] border border-white/[0.16] text-[10.5px] font-bold text-[#FF8A5B] tracking-wide">
              FULL CATALOG
            </span>
          </div>
        </div>

        {/* Floating Frosted Search Pill Bar */}
        <div className="pointer-events-auto flex items-center gap-2.5 w-full bg-[#16161a]/80 backdrop-blur-2xl focus-within:bg-[#1e1e24]/90 border border-white/[0.14] focus-within:border-[#FF6B35]/60 text-white rounded-full px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all">
          {isSearchFocused || query || selectedGenre ? (
            <button
              type="button"
              aria-label="Kembali ke Explore"
              onClick={() => {
                setIsSearchFocused(false);
                setQuery('');
                setSelectedGenre(null);
                inputRef.current?.blur();
              }}
              className="p-0.5 text-white/80 hover:text-white active:scale-90 transition-transform shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <Search className="w-4 h-4 text-[#A0A0A0] shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsSearchFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim().length >= 2) {
                recordQueryHistory(query);
              }
            }}
            placeholder="Cari lagu full atau tempel link YouTube..."
            className="w-full bg-transparent border-none p-0 text-[14px] text-white placeholder:text-[#A0A0A0] focus:ring-0 focus:outline-none"
          />
          {(query || selectedGenre) && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setQuery('');
                setSelectedGenre(null);
                inputRef.current?.focus();
              }}
              className="p-0.5 text-[#A0A0A0] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Active Genre Chip OR Quick Recent / Suggested Search Chips */}
        {selectedGenre ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.18] backdrop-blur-xl border border-white/[0.28] text-white text-[12px] font-bold">
              {selectedGenre}
              <button
                type="button"
                aria-label="Remove filter"
                onClick={() => setSelectedGenre(null)}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        ) : (
          !query &&
          !isSearchFocused && (
            <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pt-0.5">
              {(searchHistory.length > 0
                ? searchHistory
                    .filter((h): h is { id: string; kind: 'query'; query: string } => h.kind === 'query')
                    .map((h) => h.query)
                    .slice(0, 6)
                : SUGGESTED_SEARCHES
              ).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    recordQueryHistory(term);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#16161a]/70 backdrop-blur-xl border border-white/[0.12] hover:bg-white/[0.14] text-[12px] text-white/80 hover:text-white whitespace-nowrap active:scale-95 transition-all"
                >
                  {searchHistory.some((h) => h.kind === 'query' && h.query === term) && (
                    <Clock className="w-3 h-3 text-[#FF6B35]" />
                  )}
                  {term}
                </button>
              ))}
            </div>
          )
        )}
      </header>

      <main className="relative z-10 px-4 pt-4 space-y-8">
        {!isSearching && isSearchFocused ? (
          /* Dedicated Search History View (when tapping the Search Bar) */
          <div className="space-y-5">
            {searchHistory.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-bold text-white">Riwayat pencarian</h2>
                  <button
                    type="button"
                    onClick={() => {
                      clearAllHistory();
                      showToast('Riwayat pencarian dihapus');
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF6B35] hover:opacity-80 active:scale-95 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus semua
                  </button>
                </div>

                <div className="rounded-2xl bg-[#1C1C1E] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
                  {searchHistory.map((item) =>
                    item.kind === 'track' ? (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 px-3 py-2.5 hover:bg-white/[0.04] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playTrack(item.track, 'Riwayat Pencarian', [item.track]);
                            recordTrackHistory(item.track);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left active:scale-[0.99] transition-transform"
                        >
                          <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#121214] shrink-0">
                            <img
                              src={item.track.coverUrl}
                              alt={item.track.title}
                              className={`w-full h-full object-cover ${
                                item.track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                              }`}
                            />
                            <span className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <Play className="w-4 h-4 text-white fill-white" />
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-white truncate">
                              {item.track.title}
                            </p>
                            <p className="text-[12px] text-[#A0A0A0] truncate">
                              Lagu • {item.track.artist}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label="Hapus dari riwayat"
                          onClick={() => removeHistoryItem(item.id)}
                          className="p-2 text-[#A0A0A0] hover:text-white active:scale-90 transition-all shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-white/[0.04] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(item.query);
                            recordQueryHistory(item.query);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <span className="w-9 h-9 rounded-full bg-white/[0.06] flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-[#A0A0A0]" />
                          </span>
                          <span className="text-[14px] font-medium text-white truncate">
                            {item.query}
                          </span>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label="Isi ke kotak pencarian"
                            onClick={() => {
                              setQuery(item.query);
                              inputRef.current?.focus();
                            }}
                            className="p-2 text-[#A0A0A0] hover:text-[#FF6B35] active:scale-90 transition-all"
                          >
                            <ArrowUpLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Hapus dari riwayat"
                            onClick={() => removeHistoryItem(item.id)}
                            className="p-2 text-[#A0A0A0] hover:text-white active:scale-90 transition-all"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </section>
            ) : (
              <section className="space-y-3">
                <h2 className="text-[16px] font-bold text-white">Pencarian populer</h2>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        recordQueryHistory(term);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1C1C1E] border border-white/[0.06] text-[13px] font-medium text-white hover:border-[#FF6B35]/50 active:scale-95 transition-all"
                    >
                      <Search className="w-3.5 h-3.5 text-[#FF6B35]" />
                      {term}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : isSearching ? (
          <div className="space-y-6">
            {/* Top Result Highlight (100% Full-Length YouTube Music / Audius) */}
            {(ytTracks[0] || audiusTracks[0] || filteredTracks[0]) && (() => {
              const top = ytTracks[0] || audiusTracks[0] || filteredTracks[0];
              const list =
                ytTracks.length > 0
                  ? ytTracks
                  : audiusTracks.length > 0
                    ? audiusTracks
                    : filteredTracks;
              return (
                <section>
                  <p className="text-[11px] uppercase tracking-wider text-[#aaaaaa] font-semibold mb-2">
                    Top result
                  </p>
                  <div
                    onClick={() => {
                      recordTrackHistory(top, query);
                      playTrack(top, 'Global Search', list);
                    }}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181818] hover:bg-[#212121] cursor-pointer active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={top.coverUrl}
                        alt={top.title}
                        className="w-16 h-16 rounded-[6px] object-cover shrink-0 bg-[#212121]"
                      />
                      <div className="min-w-0">
                        <p className="text-[16px] font-bold text-white truncate">{top.title}</p>
                        <p className="text-[13px] text-[#aaaaaa] truncate mt-0.5">
                          Song • {top.artist}
                        </p>
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded bg-white/10 text-[11px] text-white/85">
                          {top.isOnline && <Globe className="w-3 h-3 text-[#FF6B35]" />}
                          {top.isFullStream
                            ? `Full Song • ${formatDur(top.duration)}`
                            : top.genre}
                        </span>
                      </div>
                    </div>
                    <div className="w-11 h-11 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shrink-0">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* YouTube Data API v3 Key Setup Banner (for searching ALL YouTube Music songs) */}
            {!hasYtKey && (
              <div className="p-3.5 rounded-2xl bg-[#1C1C1E] border border-[#FF6B35]/30 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-white">
                      Aktifkan Pencarian Semua Lagu YouTube Music
                    </p>
                    <p className="text-[11.5px] text-[#A0A0A0] mt-0.5 leading-relaxed">
                      Tempel link YouTube langsung di kolom cari, atau masukkan YouTube Data API v3 Key gratis agar semua lagu di YT Music bisa dicari &amp; diputar full.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowYtKeyBox((v) => !v)}
                    className="shrink-0 px-3 py-1.5 rounded-full bg-[#FF6B35] text-white text-[11px] font-bold active:scale-95 transition-transform"
                  >
                    {showYtKeyBox ? 'Tutup' : 'Atur Key'}
                  </button>
                </div>

                {showYtKeyBox && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveYouTubeApiKey(ytKeyDraft);
                      const ok = Boolean(ytKeyDraft.trim());
                      setHasYtKey(ok);
                      setShowYtKeyBox(false);
                      showToast(
                        ok
                          ? 'YouTube API Key aktif! Semua lagu YT Music bisa dicari full.'
                          : 'YouTube API Key dihapus'
                      );
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="password"
                      value={ytKeyDraft}
                      onChange={(e) => setYtKeyDraft(e.target.value)}
                      placeholder="AIzaSy..."
                      className="flex-1 bg-[#121214] border border-white/10 rounded-xl px-3 py-2 text-[12.5px] text-white placeholder:text-[#666] focus:outline-none focus:border-[#FF6B35]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-[#FF6B35] text-white text-[12px] font-bold active:scale-95 transition-transform"
                    >
                      Simpan
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* 1. YouTube Music FULL-LENGTH Songs */}
            {(ytTracks.length > 0 || isSearchingOnline) && (
              <section>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FF6B35]" />
                    <h2 className="text-[18px] font-bold text-white">
                      YouTube Music • Full Songs ({ytTracks.length})
                    </h2>
                  </div>
                  {isSearchingOnline && (
                    <Loader2 className="w-4 h-4 text-[#FF6B35] animate-spin" />
                  )}
                </div>

                {ytTracks.length > 0 && (
                  <div className="space-y-2">
                    <div className="space-y-0.5 -mx-1">
                      {ytTracks.map((track) => (
                        <div key={track.id} onClick={() => recordTrackHistory(track, query)}>
                          <SwipeableTrackRow
                            track={track}
                            contextName={`YouTube Music: ${query || selectedGenre}`}
                            contextList={ytTracks}
                          />
                        </div>
                      ))}
                    </div>

                    {ytNextPageToken && query.trim().length >= 2 && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={isLoadingMoreYt}
                        onClick={async () => {
                          setIsLoadingMoreYt(true);
                          const more = await searchYouTubeFullSongs(
                            query,
                            undefined,
                            20,
                            ytNextPageToken
                          );
                          if (more.tracks.length > 0) {
                            setYtTracks((prev) => {
                              const seen = new Set(prev.map((t) => t.id));
                              return [...prev, ...more.tracks.filter((t) => !seen.has(t.id))];
                            });
                          }
                          setYtNextPageToken(more.nextPageToken);
                          setIsLoadingMoreYt(false);
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#1C1C1E] border border-white/[0.08] hover:border-[#FF6B35]/50 text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                      >
                        {isLoadingMoreYt && <Loader2 className="w-4 h-4 text-[#FF6B35] animate-spin" />}
                        Muat lebih banyak dari YouTube Music
                      </motion.button>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 2. Audius FULL-LENGTH Open Catalog Songs */}
            {audiusTracks.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#FF6B35]" />
                    <h2 className="text-[18px] font-bold text-white">
                      Full Songs • Open Catalog ({audiusTracks.length})
                    </h2>
                  </div>
                </div>
                <div className="space-y-0.5 -mx-1">
                  {audiusTracks.map((track) => (
                    <div key={track.id} onClick={() => recordTrackHistory(track, query)}>
                      <SwipeableTrackRow
                        track={track}
                        contextName={`Full Songs: ${query || selectedGenre}`}
                        contextList={audiusTracks}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Built-in Library Songs */}
            {filteredTracks.length > 0 && (
              <section>
                <h2 className="text-[18px] font-bold text-white mb-2">
                  In sona Library ({filteredTracks.length})
                </h2>
                <div className="space-y-0.5 -mx-1">
                  {filteredTracks.map((track) => (
                    <SwipeableTrackRow
                      key={track.id}
                      track={track}
                      contextName={selectedGenre ? `${selectedGenre} Mix` : 'Search'}
                      contextList={filteredTracks}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Matching Playlists & Albums */}
            {filteredPlaylists.length > 0 && (
              <section>
                <h2 className="text-[18px] font-bold text-white mb-2.5">Albums &amp; Playlists</h2>
                <div className="space-y-1.5">
                  {filteredPlaylists.map((playlist) => (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => onOpenPlaylist(playlist.id)}
                      className="w-full flex items-center gap-3 p-1.5 rounded-lg hover:bg-[#181818] active:scale-[0.98] transition-all text-left"
                    >
                      <img
                        src={playlist.coverUrl}
                        alt={playlist.title}
                        className={`w-12 h-12 object-cover shrink-0 ${
                          playlist.category === 'artists' ? 'rounded-full' : 'rounded-[4px]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-white truncate">
                          {playlist.title}
                        </p>
                        <p className="text-[12px] text-[#aaaaaa] truncate">{playlist.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <>
            {/* 1. Quick Explore Category Tiles */}
            <section className="grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.02, type: 'spring', stiffness: 320, damping: 24 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onOpenPlaylist('live-global-pop')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-br from-[#FF6B35]/20 to-[#181818] hover:from-[#FF6B35]/30 border border-[#FF6B35]/20 text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-[#FF6B35]/20 text-[#FF6B35] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <span className="text-[14px] font-bold text-white">Global Hits</span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 320, damping: 24 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onOpenPlaylist('live-trending-full')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-[#181818] hover:from-amber-500/30 border border-amber-500/20 text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </span>
                <span className="text-[14px] font-bold text-white">Full Charts</span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.14, type: 'spring', stiffness: 320, damping: 24 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setSelectedGenre('chill')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-br from-sky-500/20 to-[#181818] hover:from-sky-500/30 border border-sky-500/20 text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Smile className="w-4 h-4" />
                </span>
                <span className="text-[14px] font-bold text-white">Moods</span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 320, damping: 24 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onOpenPlaylist('live-indo-hits')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-br from-rose-500/20 to-[#181818] hover:from-rose-500/30 border border-rose-500/20 text-left"
              >
                <span className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
                  <Mic2 className="w-4 h-4" />
                </span>
                <span className="text-[14px] font-bold text-white">Indo Hits</span>
              </motion.button>
            </section>

            {/* 2. New Albums & Singles Carousel */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">
                    PILIHAN TERBARU
                  </p>
                  <h2 className="text-[20px] font-extrabold text-white tracking-tight leading-tight">
                    New albums &amp; singles
                  </h2>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onOpenPlaylist('live-trending-full')}
                  className="px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[12px] font-semibold text-white hover:border-[#FF6B35]/50 transition-colors"
                >
                  More
                </motion.button>
              </div>

              <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                {newReleases.map((item, i) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, x: 28 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06, type: 'spring', stiffness: 300, damping: 26 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onOpenPlaylist(item.id)}
                    className="group shrink-0 w-36 text-left"
                  >
                    <div className="relative w-36 h-36 rounded-2xl overflow-hidden bg-[#1C1C1E] border border-white/[0.07] mb-2 shadow-lg">
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        loading="lazy"
                        className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ${
                          item.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                      <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(255,107,53,0.45)] group-hover:scale-105 transition-transform">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </div>
                    <p className="text-[13.5px] font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11.5px] text-[#A0A0A0] truncate mt-0.5">{item.subtitle}</p>
                  </motion.button>
                ))}
              </div>
            </section>

            {/* 3. Top Songs Ranked Charts (#1 - #8) */}
            <section className="rounded-2xl bg-[#141418] border border-white/[0.07] p-4 shadow-lg">
              <div className="flex items-end justify-between mb-3.5">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">
                    GLOBAL CHARTS • FULL SONGS
                  </p>
                  <h2 className="text-[20px] font-extrabold text-white tracking-tight leading-tight">
                    Top songs
                  </h2>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => chartTracks[0] && playTrack(chartTracks[0], 'Top Songs Chart', chartTracks)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF6B35] text-white text-[12px] font-bold shadow-[0_3px_12px_rgba(255,107,53,0.4)]"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Play all
                </motion.button>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {chartTracks.map((track, idx) => {
                  const isCurrent = currentTrack.id === track.id;
                  const isUp = idx === 0 || idx === 2 || idx === 3;
                  return (
                    <motion.button
                      key={track.id}
                      type="button"
                      initial={{ opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.04, duration: 0.3 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => playTrack(track, 'Top Songs Chart', chartTracks)}
                      className={`w-full flex items-center gap-3 py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-white/[0.04] transition-colors text-left ${
                        isCurrent ? 'bg-[#FF6B35]/12' : ''
                      }`}
                    >
                      {/* Rank + Trend */}
                      <div className="w-7 flex flex-col items-center justify-center shrink-0">
                        <span
                          className={`text-[15px] font-extrabold tabular-nums leading-none ${
                            idx === 0 ? 'text-[#FF6B35]' : 'text-white'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        {isUp ? (
                          <TrendingUp className="w-3 h-3 text-emerald-400 mt-1" />
                        ) : (
                          <Minus className="w-3 h-3 text-[#717171] mt-1" />
                        )}
                      </div>

                      {/* Cover */}
                      <div
                        className={`relative w-12 h-12 rounded-xl overflow-hidden bg-[#1C1C1E] shrink-0 ${
                          isCurrent ? 'ring-1 ring-[#FF6B35]' : ''
                        }`}
                      >
                        <img
                          src={track.coverUrl}
                          alt={track.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        {isCurrent && (
                          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                            <EqualizerBars isPlaying={isPlaying} />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[14px] font-bold truncate ${
                            isCurrent ? 'text-[#FF6B35]' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="text-[12px] text-[#A0A0A0] truncate mt-0.5">
                          {track.artist} • {CHART_PLAYS[idx]}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* 4. Featured 16:9 Widescreen Clips / Visualizers */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">
                    VIDEO &amp; VISUALIZER
                  </p>
                  <h2 className="text-[20px] font-extrabold text-white tracking-tight leading-tight">
                    Featured visuals
                  </h2>
                </div>
              </div>

              <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
                {featuredClips.map((track, i) => (
                  <motion.button
                    key={track.id}
                    type="button"
                    initial={{ opacity: 0, scale: 0.92 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06, type: 'spring', stiffness: 280, damping: 24 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playTrack(track, 'Featured Visuals', featuredClips);
                      setIsNowPlayingOpen(true);
                    }}
                    className="group shrink-0 w-60 text-left"
                  >
                    <div className="relative w-60 aspect-video rounded-2xl overflow-hidden bg-[#1C1C1E] border border-white/[0.08] shadow-lg mb-2">
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex items-center justify-center">
                        <span className="w-11 h-11 rounded-full bg-black/65 backdrop-blur-sm border border-white/15 group-hover:bg-[#FF6B35] group-hover:border-[#FF6B35] text-white flex items-center justify-center transition-colors shadow-lg">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[11px] font-bold text-white tabular-nums">
                        {formatDur(track.duration)}
                      </span>
                    </div>
                    <p className="text-[14px] font-bold text-white truncate">{track.title}</p>
                    <p className="text-[12px] text-[#A0A0A0] truncate mt-0.5">
                      {track.artist} • {track.genre}
                    </p>
                  </motion.button>
                ))}
              </div>
            </section>

            {/* 5. Moods & Genres Flat Color-Stripe Grid */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[21px] font-extrabold text-white tracking-tight">
                  Moods &amp; genres
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAllMoods((prev) => !prev)}
                  className="px-3 py-1 rounded-full border border-white/20 text-[12px] font-semibold text-white hover:bg-white/10 active:scale-95 transition-all"
                >
                  {showAllMoods ? 'Less' : 'More'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {visibleMoods.map((tile, i) => (
                  <motion.button
                    key={tile.id}
                    type="button"
                    initial={{ opacity: 0, y: 18, scale: 0.92 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: (i % 6) * 0.05, type: 'spring', stiffness: 300, damping: 24 }}
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedGenre(tile.genre)}
                    style={{
                      background: `linear-gradient(135deg, ${tile.color}dd 0%, #16161d 100%)`,
                    }}
                    className="h-16 px-4 rounded-xl border border-white/10 shadow-md flex items-center justify-between text-left"
                  >
                    <span className="text-[14px] font-bold text-white truncate drop-shadow-sm">
                      {tile.label}
                    </span>
                    <span className="w-2.5 h-2.5 rounded-full bg-white/80 shrink-0" />
                  </motion.button>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
