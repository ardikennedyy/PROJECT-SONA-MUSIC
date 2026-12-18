import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Crown,
  Database,
  Download,
  Edit3,
  EyeOff,
  HardDriveDownload,
  HardDriveUpload,
  Headphones,
  Loader2,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  Volume2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { USER_AVATAR } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { EqualizerBars } from './EqualizerBars';

interface ProfileDrawerProps {
  onOpenPlaylist: (playlistId: string) => void;
}

type DrawerView = 'menu' | 'profile' | 'edit-profile' | 'whats-new' | 'recents' | 'settings' | 'auth';
type AudioQuality = 'Low' | 'Normal' | 'High' | 'Very High' | 'Lossless';

const AVATAR_PRESETS = [
  USER_AVATAR,
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=256&q=80',
];

function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

const IOS_DOCK_CARD =
  'rounded-[26px] bg-[#1a1a22]/70 backdrop-blur-2xl border border-white/[0.14] shadow-[0_10px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.12)]';
const IOS_DOCK_PILL =
  'rounded-full bg-[#1a1a22]/80 backdrop-blur-2xl border border-white/[0.16] shadow-[0_8px_24px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.16)]';
const IOS_DOCK_ICON_BTN =
  'w-10 h-10 rounded-full bg-white/[0.09] hover:bg-white/[0.16] border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-center active:scale-95 transition-all shrink-0';
const IOS_DOCK_INPUT =
  'w-full bg-black/35 backdrop-blur-xl border border-white/[0.14] rounded-2xl px-4 py-2.5 text-[14px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF6B35]/75 focus:bg-black/45 transition-all';

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <div className="min-w-0">
      <p className="text-[14px] font-medium text-white leading-snug">{label}</p>
      {description && (
        <p className="text-[12px] text-white/55 leading-snug mt-0.5">{description}</p>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition-all duration-200 border ${
        checked
          ? 'bg-[#FF6B35] border-white/25 shadow-[0_0_14px_rgba(255,107,53,0.45)]'
          : 'bg-white/[0.1] border-white/[0.14]'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({ onOpenPlaylist }) => {
  const {
    currentTrack,
    hasActiveTrack,
    isPlaying,
    togglePlay,
    setIsNowPlayingOpen,
    likedTrackIds,
    followedArtists,
    customPlaylists,
    liveCatalog,
    livePlaylists,
    playHistory,
    playCounts,
    audioEffects,
    privateSession,
    authUser,
    userProfile,
    cloudSyncStatus,
    resolveTrack,
    setPrivateSession,
    setGaplessPlayback,
    setAudioNormalization,
    setIsProfileOpen,
    setIsEffectsOpen,
    playTrack,
    exportBackupData,
    importBackupData,
    signInWithEmail,
    signUpWithEmail,
    signOutAccount,
    syncNowToCloud,
    updateUserProfile,
    showToast,
  } = usePlayer();

  const backupInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Edit Profile form state
  const [editName, setEditName] = useState(userProfile.displayName);
  const [editHandle, setEditHandle] = useState(userProfile.handle);
  const [editBio, setEditBio] = useState(userProfile.bio);
  const [editAvatar, setEditAvatar] = useState(userProfile.avatarUrl);
  const [savingProfile, setSavingProfile] = useState(false);

  const openEditProfile = () => {
    setEditName(userProfile.displayName);
    setEditHandle(userProfile.handle);
    setEditBio(userProfile.bio);
    setEditAvatar(userProfile.avatarUrl);
    setView('edit-profile');
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Pilih file gambar (.jpg, .png, .webp)');
      return;
    }
    try {
      const compressed = await compressAvatarImage(file);
      setEditAvatar(compressed);
    } catch {
      showToast('Gagal memproses foto profil');
    }
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await updateUserProfile({
      displayName: editName,
      handle: editHandle,
      bio: editBio,
      avatarUrl: editAvatar,
    });
    setSavingProfile(false);
    setView('profile');
  };

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const res =
      authMode === 'login'
        ? await signInWithEmail(authEmail, authPassword)
        : await signUpWithEmail(authEmail, authPassword, authName);
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setAuthEmail('');
      setAuthPassword('');
      setAuthName('');
      setView('menu');
    }
  };

  // Compute live listening stats from persisted playCounts & playHistory
  const totalStreams = Object.values(playCounts).reduce((sum, n) => sum + n, 0);
  const topTrackEntry = Object.entries(playCounts).sort((a, b) => b[1] - a[1])[0];
  const topTrack = topTrackEntry ? resolveTrack(topTrackEntry[0]) : liveCatalog[0];
  const historyTracks = playHistory
    .map((id) => resolveTrack(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const [view, setView] = useState<DrawerView>('menu');

  // Settings & Privacy state
  const [streamingQuality, setStreamingQuality] = useState<AudioQuality>('Lossless');
  const [autoplay, setAutoplay] = useState(true);
  const [canvasVisuals, setCanvasVisuals] = useState(true);
  const [listeningActivity, setListeningActivity] = useState(true);
  const [recentlyPlayedPublic, setRecentlyPlayedPublic] = useState(true);
  const [allowExplicit, setAllowExplicit] = useState(true);
  const [dataSaver, setDataSaver] = useState(false);
  const [audioOnlyPodcasts, setAudioOnlyPodcasts] = useState(false);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [cacheSizeMb, setCacheSizeMb] = useState(142);

  const publicPlaylists = livePlaylists.slice(0, 4);
  const downloadedCount = customPlaylists.length + 1;

  const closeDrawer = () => setIsProfileOpen(false);

  // Lock background scroll & support Escape key while overlay sidebar is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setView((curr) => {
        if (curr === 'edit-profile') return 'profile';
        if (curr !== 'menu') return 'menu';
        setIsProfileOpen(false);
        return curr;
      });
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [setIsProfileOpen]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Sidebar profil sona"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={closeDrawer}
      className="fixed inset-0 z-[90] bg-black/58 backdrop-blur-[6px] flex justify-center"
    >
      <div className="w-full max-w-md h-full flex justify-start p-2.5 pt-[calc(10px+env(safe-area-inset-top,0px))] pb-[calc(10px+env(safe-area-inset-bottom,0px))]">
        <motion.aside
          initial={{ x: '-108%', opacity: 0.9 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '-108%', opacity: 0.9 }}
          transition={{ type: 'spring', stiffness: 370, damping: 35, mass: 0.9 }}
          drag="x"
          dragDirectionLock
          dragConstraints={{ left: -340, right: 0 }}
          dragElastic={{ left: 0.12, right: 0.04 }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -75 || info.velocity.x < -380) {
              closeDrawer();
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-[82%] max-w-[338px] h-full rounded-[32px] bg-[#121218]/86 backdrop-blur-2xl border border-white/[0.18] flex flex-col shadow-[0_28px_72px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.2)] overflow-hidden will-change-transform"
        >
          {/* Subtle Right-Edge Swipe Handle Indicator */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 z-30 w-1 h-12 rounded-full bg-white/20"
          />
          {/* Ambient Glow Layer inside iOS Glass Drawer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-12 w-56 h-56 rounded-full bg-[#FF6B35]/22 blur-[70px] orb-a"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 -right-14 w-48 h-48 rounded-full bg-[#FF6B35]/12 blur-[70px] orb-b"
          />

          {/* ================= MAIN MENU VIEW ================= */}
          {view === 'menu' && (
            <>
              {/* Account Header inside Floating iOS Glass Dock */}
              <div className="relative z-10 px-3.5 pt-3.5 pb-2 shrink-0 space-y-2.5">
                <div className={`${IOS_DOCK_CARD} p-3.5`}>
                  <div className="flex items-start justify-between gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setView('profile')}
                      className="flex items-center gap-3 text-left group flex-1 min-w-0"
                    >
                      <div className="relative shrink-0">
                        <img
                          src={userProfile.avatarUrl}
                          alt={userProfile.displayName}
                          className="w-13 h-13 w-[52px] h-[52px] rounded-full object-cover ring-2 ring-[#FF6B35]/80 shadow-[0_4px_18px_rgba(255,107,53,0.35)] group-hover:scale-105 transition-transform duration-300"
                        />
                        {privateSession ? (
                          <span
                            title="Private Session Active"
                            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#FF6B35] text-white flex items-center justify-center ring-2 ring-[#16161c]"
                          >
                            <EyeOff className="w-3 h-3" />
                          </span>
                        ) : (
                          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-[#16161c]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-[17px] font-extrabold text-white truncate leading-tight">
                          {userProfile.displayName}
                        </p>
                        <p className="text-[11.5px] text-white/55 truncate mt-0.5">
                          {authUser ? authUser.email : `${userProfile.handle} • Mode Lokal`}
                        </p>
                        <span className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#FF6B35] mt-1 group-hover:translate-x-0.5 transition-transform">
                          Lihat &amp; edit profil <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      aria-label="Close profile menu"
                      onClick={closeDrawer}
                      className={`${IOS_DOCK_ICON_BTN} text-white/70 hover:text-white`}
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </div>

                  {/* Unified iOS Dock Stats Capsule */}
                  <div className="grid grid-cols-3 gap-1 mt-3.5 p-1 rounded-full bg-black/30 border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        closeDrawer();
                        onOpenPlaylist('liked-songs');
                      }}
                      className="rounded-full hover:bg-white/[0.08] py-1.5 px-2 text-center transition-colors"
                    >
                      <p className="font-display text-[15px] font-extrabold text-white leading-none tabular-nums">
                        {likedTrackIds.length}
                      </p>
                      <p className="text-[10px] font-semibold text-white/55 mt-0.5">Favorites</p>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setView('recents')}
                      className="rounded-full hover:bg-white/[0.08] py-1.5 px-2 text-center transition-colors"
                    >
                      <p className="font-display text-[15px] font-extrabold text-white leading-none tabular-nums">
                        {totalStreams}
                      </p>
                      <p className="text-[10px] font-semibold text-white/55 mt-0.5">Diputar</p>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setView('profile')}
                      className="rounded-full hover:bg-white/[0.08] py-1.5 px-2 text-center transition-colors"
                    >
                      <p className="font-display text-[15px] font-extrabold text-[#FF6B35] leading-none tabular-nums">
                        {publicPlaylists.length + customPlaylists.length}
                      </p>
                      <p className="text-[10px] font-semibold text-white/55 mt-0.5">Playlist</p>
                    </motion.button>
                  </div>
                </div>

                {/* Cloud Sync / Account Dock Pill */}
                {authUser ? (
                  <div className={`${IOS_DOCK_PILL} flex items-center justify-between px-3.5 py-2`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center shrink-0">
                        <Cloud className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-white truncate">
                          Supabase Cloud Sync
                        </p>
                        <p className="text-[10.5px] text-white/55">
                          {cloudSyncStatus === 'syncing'
                            ? 'Menyinkronkan...'
                            : cloudSyncStatus === 'synced'
                              ? 'Tersinkron otomatis'
                              : 'Terhubung'}
                        </p>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => syncNowToCloud()}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/30 text-[#FF6B35] text-[11px] font-bold shrink-0"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      Sync
                    </motion.button>
                  </div>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setAuthError(null);
                      setView('auth');
                    }}
                    className="relative overflow-hidden shine-sweep w-full flex items-center justify-between px-4 py-2.5 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#e5521d] border border-white/25 text-white shadow-[0_8px_24px_rgba(255,107,53,0.45),inset_0_1px_0_rgba(255,255,255,0.3)]"
                  >
                    <div className="flex items-center gap-2">
                      <CloudOff className="w-4 h-4" />
                      <span className="text-[13px] font-bold">Masuk / Daftar Cloud Sync</span>
                    </div>
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                )}
              </div>

              {/* Grouped iOS Glass Dock Cards */}
              <nav className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-3.5 py-2 space-y-2.5">
                {/* Live Now Playing Floating iOS Mini-Dock Pill */}
                {hasActiveTrack && currentTrack.id !== 'sona-loading' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 }}
                    onClick={() => {
                      closeDrawer();
                      setIsNowPlayingOpen(true);
                    }}
                    className="flex items-center justify-between gap-2.5 p-2 pr-2.5 rounded-full bg-gradient-to-r from-[#FF6B35]/20 via-[#1a1a22]/80 to-[#1a1a22]/80 backdrop-blur-2xl border border-[#FF6B35]/35 shadow-[0_10px_28px_rgba(255,107,53,0.16),inset_0_1px_0_rgba(255,255,255,0.16)] cursor-pointer active:scale-[0.985] transition-transform"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-black/50 ring-1 ring-white/20 shrink-0">
                        <img
                          src={currentTrack.coverUrl}
                          alt={currentTrack.title}
                          className={`w-full h-full object-cover ${
                            currentTrack.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                          }`}
                        />
                        {isPlaying && (
                          <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <EqualizerBars isPlaying />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#FF6B35]">
                          {isPlaying ? 'Sedang diputar' : 'Terakhir diputar'}
                        </p>
                        <p className="text-[13px] font-bold text-white truncate leading-tight">
                          {currentTrack.title}
                        </p>
                        <p className="text-[11px] text-white/55 truncate">{currentTrack.artist}</p>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      whileTap={{ scale: 0.88 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      className="w-9 h-9 rounded-full bg-[#FF6B35] border border-white/25 text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(255,107,53,0.45)]"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      )}
                    </motion.button>
                  </motion.div>
                )}

                {/* Group 1: Activity */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 }}
                  className={`${IOS_DOCK_CARD} divide-y divide-white/[0.07] overflow-hidden`}
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setView('profile')}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <User className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-white">Profil &amp; Statistik</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setView('recents')}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] group-hover:bg-[#FF6B35]/20 group-hover:border-[#FF6B35]/30 group-hover:text-[#FF6B35] text-white/90 flex items-center justify-center shrink-0 transition-colors">
                        <Clock className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-white">Riwayat putar</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {playHistory.length > 0 && (
                        <span className="text-[11px] font-medium text-white/55 px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08]">
                          {playHistory.length} lagu
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setView('whats-new')}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] group-hover:bg-[#FF6B35]/20 group-hover:border-[#FF6B35]/30 group-hover:text-[#FF6B35] text-white/90 flex items-center justify-center shrink-0 transition-colors">
                        <Zap className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-white">Yang baru</span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FF6B35] border border-white/25 text-[11px] font-bold text-white shadow-[0_2px_10px_rgba(255,107,53,0.45)]">
                      <span className="live-dot w-1.5 h-1.5 rounded-full bg-white" />3
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      closeDrawer();
                      onOpenPlaylist('liked-songs');
                    }}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] group-hover:bg-[#FF6B35]/20 group-hover:border-[#FF6B35]/30 group-hover:text-[#FF6B35] text-white/90 flex items-center justify-center shrink-0 transition-colors">
                        <Download className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-white">Unduhan</span>
                    </div>
                    <span className="text-[11px] font-medium text-white/55 px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08]">
                      {downloadedCount} tersimpan
                    </span>
                  </motion.button>
                </motion.div>

                {/* Group 2: Controls & Settings */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14 }}
                  className={`${IOS_DOCK_CARD} divide-y divide-white/[0.07] overflow-hidden`}
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      closeDrawer();
                      setIsEffectsOpen(true);
                    }}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Sliders className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-white">Equalizer &amp; Audio</p>
                        <p className="text-[11.5px] text-white/55">
                          5-Band EQ • <span className="text-[#FF6B35] font-semibold">{audioEffects.eqPreset}</span>
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setView('settings')}
                    className="group w-full flex items-center justify-between px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] group-hover:bg-[#FF6B35]/20 group-hover:border-[#FF6B35]/30 group-hover:text-[#FF6B35] text-white/90 flex items-center justify-center shrink-0 transition-colors">
                        <Settings className="w-4 h-4" />
                      </span>
                      <span className="text-[14px] font-semibold text-white">
                        Pengaturan &amp; privasi
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/35 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </motion.button>
                </motion.div>

                {/* Group 3: Quick Private Session & Account Switch */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className={`${IOS_DOCK_CARD} divide-y divide-white/[0.07] overflow-hidden`}
                >
                  <div className="px-3.5 py-0.5">
                    <ToggleRow
                      label="Sesi pribadi"
                      description="Jeda riwayat & dengarkan anonim"
                      checked={privateSession}
                      onChange={setPrivateSession}
                    />
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => showToast(`Akun aktif: ${userProfile.handle}`)}
                    className="group w-full flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] group-hover:bg-[#FF6B35]/20 group-hover:border-[#FF6B35]/30 group-hover:text-[#FF6B35] text-white/90 flex items-center justify-center shrink-0 transition-colors">
                      <UserPlus className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-semibold text-white">Ganti akun</span>
                  </motion.button>
                </motion.div>
              </nav>

              {/* Floating iOS Dock Footer Pill */}
              <div className="relative z-10 px-3.5 pt-1.5 pb-[calc(12px+env(safe-area-inset-bottom,0px))] shrink-0">
                <div className={`${IOS_DOCK_PILL} h-[46px] px-4 flex items-center justify-between`}>
                  <span className="text-[11px] text-white/50 font-medium">sona Music v2.4.0</span>
                  {authUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        signOutAccount();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[12px] font-bold text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError(null);
                        setView('auth');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[12px] font-bold text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white transition-all"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      Masuk
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ================= AUTH LOGIN / SIGNUP SUB-SCREEN ================= */}
          {view === 'auth' && (
            <div className="relative z-10 flex flex-col h-full">
              <div className={`mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className={IOS_DOCK_ICON_BTN}
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-white truncate">
                    {authMode === 'login' ? 'Masuk ke sona Cloud' : 'Buat Akun sona'}
                  </h2>
                  <p className="text-[11px] text-white/55 truncate">
                    Sinkronisasi playlist, favorit &amp; EQ antar perangkat
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
                {/* Mode Toggle iOS Dock Pill */}
                <div className={`grid grid-cols-2 p-1 ${IOS_DOCK_PILL}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className={`py-2 rounded-full text-[13px] font-bold transition-all ${
                      authMode === 'login'
                        ? 'bg-[#FF6B35] text-white shadow-[0_4px_14px_rgba(255,107,53,0.4)]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthError(null);
                    }}
                    className={`py-2 rounded-full text-[13px] font-bold transition-all ${
                      authMode === 'signup'
                        ? 'bg-[#FF6B35] text-white shadow-[0_4px_14px_rgba(255,107,53,0.4)]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Daftar
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className={`${IOS_DOCK_CARD} p-4 space-y-3.5`}>
                  {authMode === 'signup' && (
                    <div>
                      <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                        Nama tampilan
                      </label>
                      <input
                        type="text"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Ardi Pratama"
                        className={IOS_DOCK_INPUT}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className={IOS_DOCK_INPUT}
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                      Kata sandi
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className={IOS_DOCK_INPUT}
                    />
                  </div>

                  {authError && (
                    <div className="p-3 rounded-2xl bg-red-500/15 border border-red-500/30 text-[12px] text-red-300">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#e5521d] border border-white/25 text-white text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(255,107,53,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] active:scale-[0.98] transition-transform disabled:opacity-50"
                  >
                    {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {authMode === 'login' ? 'Masuk sekarang' : 'Daftar & Sinkronkan'}
                  </button>
                </form>

                <p className="text-[11px] text-white/45 text-center leading-relaxed px-2">
                  Terhubung aman ke database cloud <strong className="text-white/75">sona-music</strong>{' '}
                  (Supabase PostgreSQL + Row Level Security).
                </p>
              </div>
            </div>
          )}

          {/* ================= PROFILE & STATS SUB-SCREEN ================= */}
          {view === 'profile' && (
            <div className="relative z-10 flex flex-col h-full overflow-y-auto no-scrollbar">
              <div className={`sticky top-3 z-20 mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center justify-between gap-2 shrink-0`}>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setView('menu')}
                    className={IOS_DOCK_ICON_BTN}
                  >
                    <ArrowLeft className="w-4 h-4 text-white" />
                  </button>
                  <h2 className="text-[16px] font-bold text-white">Profil &amp; Statistik</h2>
                </div>
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF6B35] border border-white/25 text-white text-[12px] font-bold shadow-[0_4px_14px_rgba(255,107,53,0.4)] active:scale-95 transition-transform"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>

              <div className="p-3.5 space-y-3.5">
                {/* Identity Card */}
                <div className={`${IOS_DOCK_CARD} p-4 space-y-4`}>
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={openEditProfile}
                      className="relative shrink-0 group"
                      aria-label="Ubah foto profil"
                    >
                      <img
                        src={userProfile.avatarUrl}
                        alt={userProfile.displayName}
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-[#FF6B35]/75 shadow-[0_6px_18px_rgba(255,107,53,0.3)]"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#FF6B35] text-white flex items-center justify-center ring-2 ring-[#16161c]">
                        <Camera className="w-3 h-3" />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[19px] font-extrabold text-white truncate">
                        {userProfile.displayName}
                      </h3>
                      <p className="text-[12px] text-white/55 truncate">{userProfile.handle}</p>
                      {userProfile.bio && (
                        <p className="text-[12px] text-white/80 mt-1 line-clamp-2">
                          {userProfile.bio}
                        </p>
                      )}
                      <p className="text-[12px] text-white/55 mt-1">
                        <strong className="text-white">{followedArtists.length}</strong> artis diikuti
                      </p>
                    </div>
                  </div>

                  {/* 3-Column Live Stats Capsule */}
                  <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-black/30 border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <div className="rounded-full py-2 px-2 text-center">
                      <p className="font-display text-[17px] font-extrabold text-white leading-none tabular-nums">
                        {likedTrackIds.length}
                      </p>
                      <p className="text-[10.5px] text-white/55 mt-1">Favorites</p>
                    </div>
                    <div className="rounded-full py-2 px-2 text-center">
                      <p className="font-display text-[17px] font-extrabold text-white leading-none tabular-nums">
                        {totalStreams}
                      </p>
                      <p className="text-[10.5px] text-white/55 mt-1">Total putar</p>
                    </div>
                    <div className="rounded-full py-2 px-2 text-center">
                      <p className="font-display text-[17px] font-extrabold text-[#FF6B35] leading-none tabular-nums">
                        {publicPlaylists.length + customPlaylists.length}
                      </p>
                      <p className="text-[10.5px] text-white/55 mt-1">Playlist</p>
                    </div>
                  </div>
                </div>

                {/* Live Listening Recap Glass Card */}
                <div className={`${IOS_DOCK_CARD} p-4 bg-gradient-to-br from-[#FF6B35]/15 via-[#1a1a22]/75 to-[#1a1a22]/75 border-[#FF6B35]/30`}>
                  <p className="text-[10.5px] uppercase tracking-wider text-[#FF6B35] font-bold">
                    Live Listening Recap
                  </p>
                  <p className="font-display text-[16px] font-bold text-white mt-1">
                    Top vibe: {topTrack?.genre ?? 'Electronic'}
                  </p>
                  <p className="text-[12px] text-white/60 mt-0.5">
                    Paling sering diputar: {topTrack?.artist ?? 'sona Music'} •{' '}
                    {topTrackEntry?.[1] ?? 0}×
                  </p>
                </div>

                {/* Public Playlists */}
                <div>
                  <h4 className="font-display text-[14px] font-bold text-white mb-2 px-1.5">
                    Playlist publik
                  </h4>
                  <div className={`${IOS_DOCK_CARD} divide-y divide-white/[0.07] overflow-hidden`}>
                    {publicPlaylists.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          closeDrawer();
                          onOpenPlaylist(pl.id);
                        }}
                        className="w-full flex items-center justify-between gap-3 p-3 hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl overflow-hidden shrink-0 ring-1 ring-white/15">
                            <img
                              src={pl.coverUrl}
                              alt={pl.title}
                              className={`w-full h-full object-cover ${
                                pl.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-white truncate">
                              {pl.title}
                            </p>
                            <p className="text-[12px] text-white/55 truncate">
                              {pl.saves} • {pl.durationLabel}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= EDIT PROFILE SUB-SCREEN ================= */}
          {view === 'edit-profile' && (
            <div className="relative z-10 flex flex-col h-full overflow-y-auto no-scrollbar">
              <div className={`sticky top-3 z-20 mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setView('profile')}
                  className={IOS_DOCK_ICON_BTN}
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-white truncate">Edit Profil</h2>
                  <p className="text-[11px] text-white/55 truncate">Ubah foto, nama, username &amp; bio</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="p-3.5 space-y-3.5">
                {/* Avatar Upload + Presets inside iOS Glass Card */}
                <div className={`${IOS_DOCK_CARD} p-4 space-y-4`}>
                  <div className="flex flex-col items-center gap-2.5">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="relative group active:scale-95 transition-transform"
                    >
                      <img
                        src={editAvatar}
                        alt="Preview avatar"
                        className="w-24 h-24 rounded-full object-cover ring-2 ring-[#FF6B35] shadow-[0_8px_24px_rgba(255,107,53,0.35)]"
                      />
                      <span className="absolute inset-0 rounded-full bg-black/45 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="w-5 h-5 text-white" />
                        <span className="text-[10px] font-bold text-white mt-0.5">Ubah</span>
                      </span>
                      <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#FF6B35] text-white flex items-center justify-center ring-2 ring-[#16161c] shadow-md">
                        <Camera className="w-4 h-4" />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="px-3.5 py-1 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[12px] font-bold text-[#FF6B35] hover:bg-[#FF6B35]/25 transition-colors"
                    >
                      Upload foto dari perangkat
                    </button>
                  </div>

                  {/* Preset Avatars Dock */}
                  <div className="space-y-2">
                    <p className="text-[11.5px] font-semibold text-white/55 text-center">
                      Atau pilih avatar preset
                    </p>
                    <div className="grid grid-cols-6 gap-2 p-2 rounded-full bg-black/30 border border-white/[0.1]">
                      {AVATAR_PRESETS.map((url, idx) => {
                        const active = editAvatar === url;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setEditAvatar(url)}
                            className={`relative aspect-square rounded-full overflow-hidden transition-transform active:scale-90 ${
                              active ? 'ring-2 ring-[#FF6B35] scale-105' : 'opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                            {active && (
                              <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
                                <Check className="w-4 h-4 text-white" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className={`${IOS_DOCK_CARD} p-4 space-y-3.5`}>
                  <div>
                    <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                      Nama tampilan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={32}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Nama kamu"
                      className={IOS_DOCK_INPUT}
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={editHandle}
                      onChange={(e) => setEditHandle(e.target.value)}
                      placeholder="@username"
                      className={IOS_DOCK_INPUT}
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-white/60 mb-1.5">
                      Bio singkat
                    </label>
                    <textarea
                      rows={3}
                      maxLength={100}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="Ceritakan selera musikmu..."
                      className={`${IOS_DOCK_INPUT} resize-none text-[13.5px]`}
                    />
                    <p className="text-[11px] text-white/45 text-right mt-1">
                      {editBio.length}/100
                    </p>
                  </div>
                </div>

                {/* Save & Cancel Floating Pill Buttons */}
                <div className="flex items-center gap-2.5 pt-1 pb-4">
                  <button
                    type="button"
                    onClick={() => setView('profile')}
                    className={`flex-1 py-3 ${IOS_DOCK_PILL} text-[14px] font-semibold text-white/85 hover:text-white active:scale-[0.98] transition-all`}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex-1 py-3 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#e5521d] border border-white/25 text-white text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(255,107,53,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] active:scale-[0.98] transition-transform disabled:opacity-50"
                  >
                    {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                    Simpan
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= WHAT'S NEW SUB-SCREEN ================= */}
          {view === 'whats-new' && (
            <div className="relative z-10 flex flex-col h-full">
              <div className={`mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className={IOS_DOCK_ICON_BTN}
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-white truncate">Yang baru</h2>
                  <p className="text-[11px] text-white/55 truncate">Rilis terbaru dari artis favoritmu</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-2.5">
                {liveCatalog.slice(0, 6).map((track, idx) => (
                  <div
                    key={track.id}
                    className={`flex items-center justify-between gap-3 p-2.5 pr-3 rounded-[24px] bg-[#1a1a22]/70 backdrop-blur-2xl border border-white/[0.14] shadow-[0_8px_22px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)]`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 ring-1 ring-white/15">
                        <img
                          src={track.coverUrl}
                          alt={track.title}
                          className={`w-full h-full object-cover ${
                            track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#FF6B35]">
                          <Sparkles className="w-3 h-3" /> {idx === 0 ? 'Hari ini' : `${idx + 1}h lalu`}
                        </span>
                        <p className="text-[14px] font-semibold text-white truncate">
                          {track.title}
                        </p>
                        <p className="text-[12px] text-white/55 truncate">{track.artist}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Play ${track.title}`}
                      onClick={() => {
                        playTrack(track, "What's new");
                        closeDrawer();
                      }}
                      className="w-10 h-10 rounded-full bg-[#FF6B35] border border-white/25 text-white flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(255,107,53,0.45)] active:scale-95 transition-transform"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= HISTORY SUB-SCREEN ================= */}
          {view === 'recents' && (
            <div className="relative z-10 flex flex-col h-full">
              <div className={`mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className={IOS_DOCK_ICON_BTN}
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-white truncate">Riwayat putar</h2>
                  <p className="text-[11px] text-white/55 truncate">Lagu yang baru saja diputar</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar p-3.5">
                <div className={`${IOS_DOCK_CARD} divide-y divide-white/[0.07] overflow-hidden`}>
                  {(historyTracks.length > 0 ? historyTracks : liveCatalog.slice(0, 6)).map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        playTrack(track, 'History');
                        closeDrawer();
                      }}
                      className="w-full flex items-center justify-between gap-3 p-3 hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl overflow-hidden shrink-0 ring-1 ring-white/15">
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            className={`w-full h-full object-cover ${
                              track.coverUrl.includes('i.ytimg.com') ? 'scale-[1.35]' : ''
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-white truncate">
                            {track.title}
                          </p>
                          <p className="text-[12px] text-white/55 truncate">
                            {track.artist} • {track.album}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[11px] font-bold text-[#FF6B35] tabular-nums shrink-0">
                        {playCounts[track.id] ?? 1}×
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= SETTINGS & PRIVACY SUB-SCREEN ================= */}
          {view === 'settings' && (
            <div className="relative z-10 flex flex-col h-full">
              <div className={`mx-3 mt-3 mb-1 h-[54px] px-2.5 ${IOS_DOCK_PILL} flex items-center gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  className={IOS_DOCK_ICON_BTN}
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                </button>
                <h2 className="text-[16px] font-bold text-white">Pengaturan &amp; privasi</h2>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-3.5 pb-8">
                {/* Playback & Audio */}
                <section className={`${IOS_DOCK_CARD} p-4`}>
                  <div className="flex items-center gap-2 text-[#FF6B35] mb-2">
                    <Volume2 className="w-4 h-4" />
                    <h3 className="text-[12px] font-bold uppercase tracking-wider">
                      Audio &amp; pemutaran
                    </h3>
                  </div>

                  {/* Audio Quality Selector */}
                  <div className="py-2">
                    <p className="text-[14px] font-medium text-white mb-2">Kualitas streaming</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(['Low', 'Normal', 'High', 'Very High', 'Lossless'] as AudioQuality[]).map(
                        (q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              setStreamingQuality(q);
                              showToast(`Kualitas audio: ${q}`);
                            }}
                            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all ${
                              streamingQuality === q
                                ? 'bg-[#FF6B35] border-white/25 text-white shadow-[0_4px_12px_rgba(255,107,53,0.4)]'
                                : 'bg-white/[0.06] border-white/[0.1] text-white/65 hover:text-white'
                            }`}
                          >
                            {q}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Open Equalizer */}
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      setIsEffectsOpen(true);
                    }}
                    className="w-full flex items-center justify-between py-3 border-y border-white/[0.07] mt-1 text-left hover:opacity-90"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-[#FF6B35]/20 border border-[#FF6B35]/30 flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4 text-[#FF6B35]" />
                      </span>
                      <div>
                        <p className="text-[14px] font-medium text-white">
                          Equalizer &amp; Crossfade
                        </p>
                        <p className="text-[12px] text-white/55">
                          {audioEffects.eqPreset} • Crossfade{' '}
                          {audioEffects.crossfadeEnabled
                            ? `${audioEffects.crossfadeDuration}s`
                            : 'Off'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/35" />
                  </button>

                  <ToggleRow
                    label="Gapless playback"
                    description="Transisi mulus tanpa jeda antar lagu"
                    checked={audioEffects.gaplessPlayback}
                    onChange={setGaplessPlayback}
                  />
                  <ToggleRow
                    label="Audio normalization"
                    description="Samakan level volume semua lagu"
                    checked={audioEffects.audioNormalization}
                    onChange={setAudioNormalization}
                  />
                  <ToggleRow
                    label="Autoplay"
                    description="Putar lagu serupa otomatis saat antrean habis"
                    checked={autoplay}
                    onChange={setAutoplay}
                  />
                  <ToggleRow
                    label="Live visualizer"
                    description="Aktifkan spektrum audio di player"
                    checked={canvasVisuals}
                    onChange={setCanvasVisuals}
                  />
                </section>

                {/* Privacy & Social */}
                <section className={`${IOS_DOCK_CARD} p-4`}>
                  <div className="flex items-center gap-2 text-[#FF6B35] mb-1">
                    <Shield className="w-4 h-4" />
                    <h3 className="text-[12px] font-bold uppercase tracking-wider">
                      Privasi &amp; sosial
                    </h3>
                  </div>

                  <ToggleRow
                    label="Sesi pribadi"
                    description="Dengarkan anonim tanpa memperbarui riwayat"
                    checked={privateSession}
                    onChange={setPrivateSession}
                  />
                  <ToggleRow
                    label="Aktivitas mendengarkan"
                    description="Bagikan lagu yang diputar di profil"
                    checked={listeningActivity}
                    onChange={setListeningActivity}
                  />
                  <ToggleRow
                    label="Tampilkan artis teratas"
                    description="Perlihatkan artis favorit secara publik"
                    checked={recentlyPlayedPublic}
                    onChange={setRecentlyPlayedPublic}
                  />
                  <ToggleRow
                    label="Izinkan konten eksplisit"
                    description="Putar lagu bertanda Explicit (E)"
                    checked={allowExplicit}
                    onChange={setAllowExplicit}
                  />
                </section>

                {/* Data & Storage */}
                <section className={`${IOS_DOCK_CARD} p-4`}>
                  <div className="flex items-center gap-2 text-[#FF6B35] mb-1">
                    <Wifi className="w-4 h-4" />
                    <h3 className="text-[12px] font-bold uppercase tracking-wider">
                      Data &amp; penyimpanan
                    </h3>
                  </div>

                  <ToggleRow
                    label="Hemat data"
                    description="Turunkan bitrate pada jaringan seluler"
                    checked={dataSaver}
                    onChange={setDataSaver}
                  />
                  <ToggleRow
                    label="Podcast audio saja"
                    description="Hemat kuota saat memutar podcast"
                    checked={audioOnlyPodcasts}
                    onChange={setAudioOnlyPodcasts}
                  />

                  <div className="flex items-center justify-between pt-3 mt-1 border-t border-white/[0.07]">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center shrink-0">
                        <Database className="w-4 h-4 text-white/75" />
                      </span>
                      <div>
                        <p className="text-[14px] font-medium text-white">Cache penyimpanan</p>
                        <p className="text-[12px] text-white/55">{cacheSizeMb} MB digunakan</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCacheSizeMb(0);
                        showToast('Cache berhasil dibersihkan (142 MB)');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.14] text-[12px] font-semibold text-white active:scale-95 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#FF6B35]" />
                      Bersihkan
                    </button>
                  </div>

                  {/* Backup & Restore JSON */}
                  <div className="pt-3 mt-3 border-t border-white/[0.07] space-y-2.5">
                    <div>
                      <p className="text-[14px] font-medium text-white">Backup &amp; Pulihkan Data</p>
                      <p className="text-[12px] text-white/55">
                        Simpan atau pindahkan playlist, favorit, EQ &amp; riwayat (.json)
                      </p>
                    </div>
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          importBackupData(file);
                          e.target.value = '';
                        }
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={exportBackupData}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-gradient-to-r from-[#FF6B35] to-[#e5521d] border border-white/25 text-white text-[12px] font-bold shadow-[0_6px_18px_rgba(255,107,53,0.35)] active:scale-95 transition-transform"
                      >
                        <HardDriveDownload className="w-3.5 h-3.5" />
                        Export JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => backupInputRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.14] text-white text-[12px] font-semibold active:scale-95 transition-all"
                      >
                        <HardDriveUpload className="w-3.5 h-3.5 text-[#FF6B35]" />
                        Import JSON
                      </button>
                    </div>
                  </div>
                </section>

                {/* Notifications */}
                <section className={`${IOS_DOCK_CARD} p-4`}>
                  <div className="flex items-center gap-2 text-[#FF6B35] mb-1">
                    <Bell className="w-4 h-4" />
                    <h3 className="text-[12px] font-bold uppercase tracking-wider">Notifikasi</h3>
                  </div>
                  <ToggleRow
                    label="Notifikasi push"
                    description="Rilis baru, mix pilihan, dan pembaruan"
                    checked={pushNotifications}
                    onChange={setPushNotifications}
                  />
                </section>
              </div>
            </div>
          )}
        </motion.aside>
      </div>
    </motion.div>
  );
};
