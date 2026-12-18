import React, { Suspense, lazy, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { ActiveTab } from './types/music';
import { HomeScreen } from './screens/HomeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { MiniPlayer } from './components/MiniPlayer';
import { BottomNav } from './components/BottomNav';
import { SplashScreen } from './components/SplashScreen';
import { Toast } from './components/Toast';

// Lazy-load secondary screens & modals so initial app load is super fast and light
const PlaylistDetailScreen = lazy(() =>
  import('./screens/PlaylistDetailScreen').then((m) => ({ default: m.PlaylistDetailScreen }))
);
const ArtistProfileScreen = lazy(() =>
  import('./screens/ArtistProfileScreen').then((m) => ({ default: m.ArtistProfileScreen }))
);
const NowPlayingScreen = lazy(() =>
  import('./screens/NowPlayingScreen').then((m) => ({ default: m.NowPlayingScreen }))
);
const AudioEffectsModal = lazy(() =>
  import('./components/AudioEffectsModal').then((m) => ({ default: m.AudioEffectsModal }))
);
const QueueDrawer = lazy(() =>
  import('./components/QueueDrawer').then((m) => ({ default: m.QueueDrawer }))
);
const DeviceConnectModal = lazy(() =>
  import('./components/DeviceConnectModal').then((m) => ({ default: m.DeviceConnectModal }))
);
const ExpandedLyricsModal = lazy(() =>
  import('./components/ExpandedLyricsModal').then((m) => ({ default: m.ExpandedLyricsModal }))
);
const ProfileDrawer = lazy(() =>
  import('./components/ProfileDrawer').then((m) => ({ default: m.ProfileDrawer }))
);
const SoundscapesTimerModal = lazy(() =>
  import('./components/SoundscapesTimerModal').then((m) => ({ default: m.SoundscapesTimerModal }))
);
const LyricsCardModal = lazy(() =>
  import('./components/LyricsCardModal').then((m) => ({ default: m.LyricsCardModal }))
);
const VibeTunerModal = lazy(() =>
  import('./components/VibeTunerModal').then((m) => ({ default: m.VibeTunerModal }))
);
const SaveToPlaylistModal = lazy(() =>
  import('./components/SaveToPlaylistModal').then((m) => ({ default: m.SaveToPlaylistModal }))
);
const TrackOptionsSheet = lazy(() =>
  import('./components/TrackOptionsSheet').then((m) => ({ default: m.TrackOptionsSheet }))
);

const SonaAppShell: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [activeArtistName, setActiveArtistName] = useState<string | null>(null);

  const {
    isNowPlayingOpen,
    isQueueOpen,
    isEffectsOpen,
    isDevicesOpen,
    isLyricsExpanded,
    isProfileOpen,
    isSoundscapesOpen,
    isLyricsCardOpen,
    isVibeTunerOpen,
    trackToSave,
    optionsTrack,
    setIsNowPlayingOpen,
    resolvePlaylist,
  } = usePlayer();

  const handleSelectTab = (tab: ActiveTab) => {
    const isAlreadyHome = tab === activeTab && !activePlaylistId && !activeArtistName;
    setActiveTab(tab);
    setActivePlaylistId(null);
    setActiveArtistName(null);
    if (isAlreadyHome) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleOpenPlaylist = (playlistId: string) => {
    const pl = resolvePlaylist(playlistId);
    if (pl && pl.category === 'artists') {
      setActivePlaylistId(null);
      setActiveArtistName(pl.title);
      return;
    }
    setActiveArtistName(null);
    setActivePlaylistId(playlistId);
  };

  const handleOpenArtist = (artistName: string) => {
    setIsNowPlayingOpen(false);
    setActivePlaylistId(null);
    setActiveArtistName(artistName);
  };

  const isDetailOpen = Boolean(activeArtistName || activePlaylistId);

  return (
    <div className="min-h-screen w-full bg-[#05070a] flex justify-center">
      <div className="w-full max-w-md min-h-screen bg-[#08080b] relative shadow-[0_0_80px_rgba(0,0,0,0.85)]">
        {/* Underlying App Shell subtly recedes when Sidebar Overlay is open for native depth */}
        <div
          className={`min-h-screen transition-[transform,filter] duration-300 ease-out origin-right ${
            isProfileOpen ? 'scale-[0.97] brightness-[0.82]' : ''
          }`}
        >
          {/* Keep Primary Tabs Mounted for Instant 0ms Switching (Zero Black Screen / Reload) */}
          <div className={!isDetailOpen && activeTab === 'home' ? 'block' : 'hidden'}>
            <HomeScreen
              onOpenPlaylist={handleOpenPlaylist}
              onOpenSearch={() => handleSelectTab('search')}
            />
          </div>
          <div className={!isDetailOpen && activeTab === 'search' ? 'block' : 'hidden'}>
            <SearchScreen onOpenPlaylist={handleOpenPlaylist} />
          </div>
          <div className={!isDetailOpen && activeTab === 'library' ? 'block' : 'hidden'}>
            <LibraryScreen onOpenPlaylist={handleOpenPlaylist} />
          </div>

          {/* Detail Screens with Silky Native Slide Transition */}
          <Suspense fallback={null}>
            {activeArtistName && (
              <motion.div
                key={`artist-${activeArtistName}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="will-change-transform"
              >
                <ArtistProfileScreen
                  artistName={activeArtistName}
                  onBack={() => setActiveArtistName(null)}
                  onOpenArtist={handleOpenArtist}
                  onOpenPlaylist={handleOpenPlaylist}
                />
              </motion.div>
            )}

            {!activeArtistName && activePlaylistId && (
              <motion.div
                key={`playlist-${activePlaylistId}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="will-change-transform"
              >
                <PlaylistDetailScreen
                  playlistId={activePlaylistId}
                  onBack={() => setActivePlaylistId(null)}
                />
              </motion.div>
            )}
          </Suspense>
        </div>

        {/* Global Floating Mini-Player & Bottom Navigation (kept at viewport root for true fixed positioning) */}
        <MiniPlayer />
        <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

        {/* Lazy-Loaded Overlays & Modals */}
        <Suspense fallback={null}>
          {/* Fullscreen Now Playing Slide-Up */}
          <AnimatePresence>
            {isNowPlayingOpen && (
              <NowPlayingScreen key="now-playing" onOpenArtist={handleOpenArtist} />
            )}
          </AnimatePresence>

          {/* Fullscreen Synced Lyrics Overlay */}
          <AnimatePresence>
            {isLyricsExpanded && <ExpandedLyricsModal key="expanded-lyrics" />}
          </AnimatePresence>

          {/* Audio Effects (5-Band EQ + Crossfade + Gapless + Normalization) */}
          <AnimatePresence>
            {isEffectsOpen && <AudioEffectsModal key="audio-effects" />}
          </AnimatePresence>

          {/* Interactive Queue Drawer */}
          <AnimatePresence>
            {isQueueOpen && <QueueDrawer key="queue-drawer" />}
          </AnimatePresence>

          {/* Device Connect Modal */}
          <AnimatePresence>
            {isDevicesOpen && <DeviceConnectModal key="device-connect" />}
          </AnimatePresence>

          {/* Left Profile, Settings & Privacy Drawer */}
          <AnimatePresence>
            {isProfileOpen && (
              <ProfileDrawer key="profile-drawer" onOpenPlaylist={handleOpenPlaylist} />
            )}
          </AnimatePresence>

          {/* Ambient Soundscapes Mixer & Sleep Timer */}
          <AnimatePresence>
            {isSoundscapesOpen && <SoundscapesTimerModal key="soundscapes-timer" />}
          </AnimatePresence>

          {/* Shareable Lyrics Card Studio */}
          <AnimatePresence>
            {isLyricsCardOpen && <LyricsCardModal key="lyrics-card" />}
          </AnimatePresence>

          {/* Vibe Tuner Mood Radio Builder */}
          <AnimatePresence>
            {isVibeTunerOpen && <VibeTunerModal key="vibe-tuner" />}
          </AnimatePresence>

          {/* Save to Playlist Modal */}
          <AnimatePresence>
            {trackToSave && <SaveToPlaylistModal key="save-to-playlist" />}
          </AnimatePresence>

          {/* Track Three-Dot Options Bottom Sheet */}
          <AnimatePresence>
            {optionsTrack && (
              <TrackOptionsSheet
                key="track-options"
                onOpenArtist={handleOpenArtist}
                onOpenPlaylist={handleOpenPlaylist}
              />
            )}
          </AnimatePresence>
        </Suspense>

        {/* Official YouTube IFrame Player Host (kept mounted cleanly off-canvas so no black box covers the UI) */}
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 w-[240px] h-[135px] overflow-hidden pointer-events-none"
        >
          <div id="sona-yt-player-host" className="w-full h-full" />
        </div>

        {/* Floating Toast */}
        <Toast />

        {/* Smooth Opening Brand Splash Animation */}
        <AnimatePresence>
          {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
        </AnimatePresence>
      </div>
    </div>
  );
};

class SonaErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030303] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-[20px] font-bold">sona encountered a hiccup</h1>
          <p className="text-[13px] text-[#aaaaaa] max-w-xs">
            Tap below to cleanly reload the player without losing your saved playlists.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-white text-[#030303] text-[13px] font-bold"
          >
            Reload sona
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <SonaErrorBoundary>
      <MotionConfig
        reducedMotion="user"
        transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
      >
        <PlayerProvider>
          <SonaAppShell />
        </PlayerProvider>
      </MotionConfig>
    </SonaErrorBoundary>
  );
}

export default App;
