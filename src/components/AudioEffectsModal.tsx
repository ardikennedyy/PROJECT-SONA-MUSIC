import React from 'react';
import { motion } from 'framer-motion';
import { Sliders, X } from 'lucide-react';
import { EQ_FREQUENCIES } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { EQPresetName } from '../types/music';

const PRESET_LIST: EQPresetName[] = [
  'Flat',
  'Bass Booster',
  'Pop',
  'Acoustic',
  'Vocal Booster',
];

export const AudioEffectsModal: React.FC = () => {
  const {
    audioEffects,
    setIsEffectsOpen,
    updateEqBand,
    applyEqPreset,
    setCrossfadeEnabled,
    setCrossfadeDuration,
    setGaplessPlayback,
    setAudioNormalization,
  } = usePlayer();

  const coords = audioEffects.eqBands.map((db, i) => ({
    x: 16 + i * 67,
    y: 44 - (db / 12) * 30,
  }));
  const polylinePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `16,84 ${polylinePoints} ${coords[coords.length - 1].x},84`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsEffectsOpen(false)}
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] overflow-y-auto no-scrollbar rounded-t-3xl bg-[#121214] border-t border-white/[0.09] p-5 pb-8 text-white shadow-2xl"
      >
        {/* Drag Handle */}
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B35]/15 border border-[#FF6B35]/30 text-[#FF6B35] flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-extrabold text-white tracking-tight">Audio Effects</h2>
              <p className="text-[12px] text-[#A0A0A0]">5-Band Web Audio Equalizer</p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label="Close audio effects"
            onClick={() => setIsEffectsOpen(false)}
            className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[#A0A0A0] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        {/* 5-Band Equalizer Section */}
        <section className="rounded-2xl bg-[#1C1C1E] p-4 mb-3.5 border border-white/[0.06] shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[14px] font-bold text-white">5-Band Equalizer</span>
            <span className="text-[11px] font-bold text-[#FF6B35] px-2.5 py-0.5 rounded-full bg-[#FF6B35]/15 border border-[#FF6B35]/30">
              {audioEffects.eqPreset}
            </span>
          </div>

          {/* Preset Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3.5">
            {PRESET_LIST.map((preset) => {
              const active = audioEffects.eqPreset === preset;
              return (
                <motion.button
                  key={preset}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => applyEqPreset(preset)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#FF6B35] text-white font-bold shadow-[0_3px_10px_rgba(255,107,53,0.4)]'
                      : 'bg-[#121214] border border-white/[0.07] text-[#CCCCCC] font-medium hover:text-white'
                  }`}
                >
                  {preset}
                </motion.button>
              );
            })}
          </div>

          {/* Live Frequency Response Curve with Warm Orange Glow Fill */}
          <div className="w-full h-24 rounded-xl bg-[#0D0D10] mb-4 px-2 flex items-center justify-center border border-white/[0.06]">
            <svg viewBox="0 0 300 88" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FF6B35" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="44" x2="300" y2="44" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
              <polygon fill="url(#eqFill)" points={areaPoints} />
              <polyline
                fill="none"
                stroke="#FF6B35"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
              {coords.map((pt, i) => (
                <circle
                  key={EQ_FREQUENCIES[i].label}
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill="#FF6B35"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>

          {/* 5 Interactive Sliders */}
          <div className="space-y-3">
            {EQ_FREQUENCIES.map((band, idx) => {
              const val = audioEffects.eqBands[idx];
              return (
                <div key={band.label} className="flex items-center gap-3">
                  <span className="w-12 text-[12px] font-semibold text-[#A0A0A0] tabular-nums">
                    {band.label}
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={val}
                    onChange={(e) => updateEqBand(idx, Number(e.target.value))}
                    className="sona-range flex-1"
                  />
                  <span
                    className={`w-12 text-right text-[12px] font-bold tabular-nums ${
                      val !== 0 ? 'text-[#FF6B35]' : 'text-white/80'
                    }`}
                  >
                    {val > 0 ? `+${val}` : val} dB
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Crossfade Section */}
        <section className="rounded-2xl bg-[#1C1C1E] p-4 mb-3.5 border border-white/[0.06] space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[14px] font-bold text-white">Crossfade</p>
              <p className="text-[12px] text-[#A0A0A0]">Transisi halus antar lagu</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={audioEffects.crossfadeEnabled}
              onClick={() => setCrossfadeEnabled(!audioEffects.crossfadeEnabled)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                audioEffects.crossfadeEnabled ? 'bg-[#FF6B35]' : 'bg-[#2E2E32]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  audioEffects.crossfadeEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {audioEffects.crossfadeEnabled && (
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-[#A0A0A0]">0s</span>
                <span className="text-[12px] text-[#FF6B35] font-bold tabular-nums">
                  {audioEffects.crossfadeDuration}s
                </span>
                <span className="text-[11px] text-[#A0A0A0]">12s</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={audioEffects.crossfadeDuration}
                onChange={(e) => setCrossfadeDuration(Number(e.target.value))}
                className="sona-range w-full"
              />
            </div>
          )}
        </section>

        {/* Gapless Playback & Audio Normalization */}
        <section className="rounded-2xl bg-[#1C1C1E] p-4 border border-white/[0.06] space-y-4 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[14px] font-bold text-white">Gapless Playback</p>
              <p className="text-[12px] text-[#A0A0A0]">Tanpa jeda hening antar lagu</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={audioEffects.gaplessPlayback}
              onClick={() => setGaplessPlayback(!audioEffects.gaplessPlayback)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                audioEffects.gaplessPlayback ? 'bg-[#FF6B35]' : 'bg-[#2E2E32]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  audioEffects.gaplessPlayback ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="h-px bg-white/[0.06]" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-[14px] font-bold text-white">Audio Normalization</p>
              <p className="text-[12px] text-[#A0A0A0]">Volume seimbang via Dynamics Compressor</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={audioEffects.audioNormalization}
              onClick={() => setAudioNormalization(!audioEffects.audioNormalization)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                audioEffects.audioNormalization ? 'bg-[#FF6B35]' : 'bg-[#2E2E32]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  audioEffects.audioNormalization ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>
      </motion.div>
    </motion.div>
  );
};
