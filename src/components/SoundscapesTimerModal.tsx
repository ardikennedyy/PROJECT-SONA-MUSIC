import React from 'react';
import { motion } from 'framer-motion';
import { CloudRain, Disc3, Moon, VolumeX, Wind, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { SleepTimerMode } from '../types/music';

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

const TIMER_OPTIONS: { id: SleepTimerMode; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: '15', label: '15 min' },
  { id: '30', label: '30 min' },
  { id: '45', label: '45 min' },
  { id: '60', label: '1 hour' },
  { id: 'end-of-track', label: 'End of track' },
];

export const SoundscapesTimerModal: React.FC = () => {
  const {
    ambient,
    sleepTimerMode,
    sleepRemainingSeconds,
    setAmbientLevel,
    resetAmbient,
    setSleepTimer,
    setIsSoundscapesOpen,
  } = usePlayer();

  const hasAnyAmbient = ambient.rain > 0 || ambient.vinyl > 0 || ambient.wind > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsSoundscapesOpen(false)}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] overflow-y-auto no-scrollbar rounded-t-3xl bg-[#121214] border-t border-white/[0.09] p-5 pb-8 text-white shadow-2xl"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[18px] font-bold text-white">Soundscapes &amp; Sleep Timer</h2>
            <p className="text-[12px] text-[#aaaaaa]">
              Layer ambient textures over your music
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setIsSoundscapesOpen(false)}
            className="p-2 rounded-full text-[#aaaaaa] hover:text-white hover:bg-white/10 active:scale-90 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Ambient Soundscapes Mixer */}
        <section className="rounded-2xl bg-[#1C1C1E] p-4 border border-white/[0.06] mb-3.5 space-y-4 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-white">Ambient Mixer</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAmbientLevel('rain', 0.55);
                  setAmbientLevel('vinyl', 0.35);
                  setAmbientLevel('wind', 0);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#212121] hover:bg-[#2b2b2b] text-[11px] font-semibold text-white/90"
              >
                Rainy Lo-Fi
              </button>
              {hasAnyAmbient && (
                <button
                  type="button"
                  onClick={resetAmbient}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF6B35]/15 text-[#FF8A5B] text-[11px] font-semibold"
                >
                  <VolumeX className="w-3 h-3" /> Mute
                </button>
              )}
            </div>
          </div>

          {/* Rain Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setAmbientLevel('rain', ambient.rain > 0 ? 0 : 0.6)}
                className="flex items-center gap-2.5 text-left"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    ambient.rain > 0
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'bg-[#212121] text-[#aaaaaa]'
                  }`}
                >
                  <CloudRain className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-white">Rain on Window</p>
                  <p className="text-[11px] text-[#aaaaaa]">Soft steady rainfall</p>
                </div>
              </button>
              <span className="text-[12px] text-[#cccccc] tabular-nums w-10 text-right">
                {Math.round(ambient.rain * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambient.rain}
              onChange={(e) => setAmbientLevel('rain', Number(e.target.value))}
              className="sona-range w-full"
            />
          </div>

          {/* Vinyl Crackle Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setAmbientLevel('vinyl', ambient.vinyl > 0 ? 0 : 0.45)}
                className="flex items-center gap-2.5 text-left"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    ambient.vinyl > 0
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-[#212121] text-[#aaaaaa]'
                  }`}
                >
                  <Disc3 className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-white">Vinyl Crackle</p>
                  <p className="text-[11px] text-[#aaaaaa]">Warm analog turntable texture</p>
                </div>
              </button>
              <span className="text-[12px] text-[#cccccc] tabular-nums w-10 text-right">
                {Math.round(ambient.vinyl * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambient.vinyl}
              onChange={(e) => setAmbientLevel('vinyl', Number(e.target.value))}
              className="sona-range w-full"
            />
          </div>

          {/* Night Wind Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setAmbientLevel('wind', ambient.wind > 0 ? 0 : 0.5)}
                className="flex items-center gap-2.5 text-left"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    ambient.wind > 0
                      ? 'bg-indigo-500/20 text-indigo-400'
                      : 'bg-[#212121] text-[#aaaaaa]'
                  }`}
                >
                  <Wind className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-white">Night Breeze</p>
                  <p className="text-[11px] text-[#aaaaaa]">Deep calming low-frequency hum</p>
                </div>
              </button>
              <span className="text-[12px] text-[#cccccc] tabular-nums w-10 text-right">
                {Math.round(ambient.wind * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambient.wind}
              onChange={(e) => setAmbientLevel('wind', Number(e.target.value))}
              className="sona-range w-full"
            />
          </div>
        </section>

        {/* 2. Sleep Timer */}
        <section className="rounded-2xl bg-[#1C1C1E] p-4 border border-white/[0.06] space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-[#FF6B35]" />
              <span className="text-[14px] font-bold text-white">Sleep Timer</span>
            </div>
            {sleepRemainingSeconds !== null ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B35]/20 text-[#FF8A5B] text-[12px] font-bold tabular-nums">
                {formatCountdown(sleepRemainingSeconds)} left
              </span>
            ) : sleepTimerMode === 'end-of-track' ? (
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white text-[11px] font-semibold">
                End of track
              </span>
            ) : null}
          </div>

          <p className="text-[12px] text-[#aaaaaa]">
            Automatically fades out music &amp; soundscapes smoothly before pausing.
          </p>

          <div className="grid grid-cols-3 gap-2">
            {TIMER_OPTIONS.map((opt) => {
              const active = sleepTimerMode === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setSleepTimer(opt.id)}
                  className={`py-2.5 px-2 rounded-xl text-[12px] font-bold transition-all ${
                    active
                      ? 'bg-[#FF6B35] text-white shadow-[0_3px_10px_rgba(255,107,53,0.4)]'
                      : 'bg-[#121214] border border-white/[0.06] text-[#CCCCCC] hover:text-white'
                  }`}
                >
                  {opt.label}
                </motion.button>
              );
            })}
          </div>
        </section>
      </motion.div>
    </motion.div>
  );
};
