import React, { useEffect, useMemo } from 'react';
import { ArrowLeft, BadgeCheck, Bell, Play, Radio, Shuffle } from 'lucide-react';
import { DEFAULT_COVER_URL } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { SwipeableTrackRow } from '../components/SwipeableTrackRow';
import { motion } from 'framer-motion';
import { Pressable, Reveal, StaggerItem, StaggerRow } from '../components/Motion';

interface ArtistProfileScreenProps {
  artistName: string;
  onBack: () => void;
  onOpenArtist: (name: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
}

export const ArtistProfileScreen: React.FC<ArtistProfileScreenProps> = ({
  artistName,
  onBack,
  onOpenArtist,
  onOpenPlaylist,
}) => {
  const {
    currentTrack,
    localTracks,
    savedOnlineTracks,
    liveCatalog,
    livePlaylists,
    playTrack,
    toggleFollowArtist,
    isFollowingArtist,
  } = usePlayer();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [artistName]);

  const artistTracks = useMemo(() => {
    const pool = [...savedOnlineTracks, ...liveCatalog, ...localTracks];
    if (!pool.some((t) => t.id === currentTrack.id)) pool.unshift(currentTrack);
    const seen = new Set<string>();
    const uniquePool = pool.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

    const exact = uniquePool.filter((t) =>
      t.artist.toLowerCase().includes(artistName.toLowerCase())
    );
    if (exact.length >= 3) return exact;
    const extras = uniquePool
      .filter((t) => !exact.some((e) => e.id === t.id))
      .slice(0, Math.max(0, 5 - exact.length));
    return [...exact, ...extras];
  }, [artistName, currentTrack, localTracks, savedOnlineTracks, liveCatalog]);

  const bannerUrl = artistTracks[0]?.coverUrl || DEFAULT_COVER_URL;
  const listenersText = 'Live Artist on sona';
  const bioText = `Dengarkan lagu-lagu terbaik dari ${artistName} secara langsung di sona.`;

  const relatedAlbums = useMemo(() => livePlaylists.slice(0, 4), [livePlaylists]);

  const similarArtists = useMemo(() => {
    const seen = new Set<string>([artistName.toLowerCase()]);
    const result: { id: string; title: string; coverUrl: string }[] = [];
    for (const track of liveCatalog) {
      const key = track.artist.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ id: `artist-${track.id}`, title: track.artist, coverUrl: track.coverUrl });
      if (result.length >= 6) break;
    }
    return result;
  }, [artistName, liveCatalog]);

  const subscribed = isFollowingArtist(artistName);

  return (
    <div className="min-h-screen bg-[#08080b] pb-36 relative">
      {/* Floating iOS Dock Top Header */}
      <header className="fixed top-0 left-0 right-0 max-w-md mx-auto z-30 px-3 pt-3 pointer-events-none">
        <div className="pointer-events-auto h-[54px] px-2 rounded-full bg-[#16161a]/65 backdrop-blur-2xl border border-white/[0.16] shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label="Go back"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-white/[0.1] border border-white/[0.14] hover:bg-white/[0.18] text-white flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </motion.button>
            <span className="text-[15px] font-bold text-white truncate">{artistName}</span>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.1] border border-white/[0.14] text-[10.5px] font-bold text-[#FF8A5B] shrink-0">
            <BadgeCheck className="w-3.5 h-3.5 text-[#FF6B35]" />
            Artist
          </span>
        </div>
      </header>

      {/* Hero Artist Banner */}
      <div className="relative h-72 w-full overflow-hidden bg-[#121214]">
        <img
          src={bannerUrl}
          alt={artistName}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08080b] via-[#08080b]/45 to-black/25" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="absolute bottom-4 left-4 right-4"
        >
          <div className="flex items-center gap-1.5 text-white/90 text-[12px] font-semibold mb-1">
            <BadgeCheck className="w-4 h-4 text-[#FF6B35] fill-[#FF6B35]/20" />
            Verified Artist
          </div>
          <h1 className="text-[32px] font-extrabold text-white tracking-tight leading-none">
            {artistName}
          </h1>
          <p className="text-[13px] text-[#CCCCCC] mt-1.5">{listenersText}</p>
        </motion.div>
      </div>

      <main className="px-4 pt-3 space-y-7">
        {/* Subscribe + Play Radio + Shuffle */}
        <section className="flex items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => toggleFollowArtist(artistName)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[13px] font-bold transition-colors ${
              subscribed
                ? 'bg-[#1C1C1E] text-white border border-white/15'
                : 'bg-white text-[#08080b]'
            }`}
          >
            {subscribed && <Bell className="w-3.5 h-3.5 text-[#FF6B35]" />}
            {subscribed ? 'Subscribed' : 'Subscribe'}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => playTrack(artistTracks[0], `${artistName} Radio`, artistTracks)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#FF6B35] text-white text-[13px] font-bold shadow-[0_4px_14px_rgba(255,107,53,0.35)]"
          >
            <Radio className="w-4 h-4 text-white" />
            Radio
          </motion.button>

          <button
            type="button"
            aria-label="Shuffle artist"
            onClick={() => {
              const rand = artistTracks[Math.floor(Math.random() * artistTracks.length)];
              playTrack(rand, artistName, artistTracks);
            }}
            className="w-10 h-10 rounded-full bg-[#212121] hover:bg-[#2b2b2b] text-white flex items-center justify-center active:scale-90 transition-all shrink-0"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </section>

        {/* Top Songs */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[20px] font-extrabold text-white tracking-tight">Top songs</h2>
            <button
              type="button"
              onClick={() => playTrack(artistTracks[0], artistName, artistTracks)}
              className="flex items-center gap-1 px-3 py-1 rounded-full border border-white/20 text-[12px] font-semibold text-white hover:bg-white/10 active:scale-95 transition-all"
            >
              <Play className="w-3 h-3 fill-current" /> Play all
            </button>
          </div>
          <div className="space-y-0.5 -mx-1">
            {artistTracks.map((track) => (
              <SwipeableTrackRow
                key={track.id}
                track={track}
                contextName={artistName}
                contextList={artistTracks}
              />
            ))}
          </div>
        </section>

        {/* Albums */}
        <section>
          <Reveal>
            <h2 className="text-[20px] font-extrabold text-white tracking-tight mb-3">
              Albums &amp; singles
            </h2>
          </Reveal>
          <StaggerRow className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
            {relatedAlbums.map((album) => (
              <StaggerItem key={album.id} className="shrink-0">
                <Pressable
                  onClick={() => onOpenPlaylist(album.id)}
                  className="group w-32 text-left block"
                >
                  <div className="w-32 h-32 rounded-xl overflow-hidden bg-[#1C1C1E] shadow-md mb-2">
                    <img
                      src={album.coverUrl}
                      alt={album.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <p className="text-[13px] font-semibold text-white truncate">{album.title}</p>
                  <p className="text-[12px] text-[#A0A0A0] truncate">{album.subtitle}</p>
                </Pressable>
              </StaggerItem>
            ))}
          </StaggerRow>
        </section>

        {/* Fans might also like */}
        {similarArtists.length > 0 && (
          <section>
            <Reveal>
              <h2 className="text-[20px] font-extrabold text-white tracking-tight mb-3">
                Fans might also like
              </h2>
            </Reveal>
            <StaggerRow className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
              {similarArtists.map((artist) => (
                <StaggerItem key={artist.id} className="shrink-0">
                  <Pressable
                    onClick={() => onOpenArtist(artist.title)}
                    className="group w-24 flex flex-col items-center text-center"
                  >
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-[#1C1C1E] ring-1 ring-white/10 mb-2">
                      <img
                        src={artist.coverUrl}
                        alt={artist.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <p className="text-[13px] font-semibold text-white truncate w-full">
                      {artist.title}
                    </p>
                    <p className="text-[11px] text-[#A0A0A0]">Artist</p>
                  </Pressable>
                </StaggerItem>
              ))}
            </StaggerRow>
          </section>
        )}

        {/* About */}
        <Reveal>
          <section className="rounded-2xl bg-[#1C1C1E] p-4 border border-white/[0.06]">
            <h3 className="text-[15px] font-bold text-white mb-1.5">About</h3>
            <p className="text-[13px] text-[#A0A0A0] leading-relaxed">{bioText}</p>
          </section>
        </Reveal>
      </main>
    </div>
  );
};
