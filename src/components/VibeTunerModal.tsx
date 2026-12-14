import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Radio, Sparkles, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

export const VibeTunerModal: React.FC = () => {
  const { playTrack, setIsVibeTunerOpen, setIsNowPlayingOpen, liveCatalog } = usePlayer();

  // 0 = Chill, 100 = Energetic
  const [energy, setEnergy] = useState(65);
  // 0 = Acoustic / Lo-Fi, 100 = Electronic / Synth
  const [texture, setTexture] = useState(75);

  const vibeTitle = useMemo(() => {
    if (energy >= 60 && texture >= 60) return 'Midnight Synth Drive';
    if (energy < 50 && texture < 50) return 'Cozy Lo-Fi & Acoustic';
    if (energy >= 60 && texture < 60) return 'Indie & Pop Energy';
    return 'Dreamy Ambient Drift';
  }, [energy, texture]);

  // Score every track by how closely its BPM & mood match the user's 2 sliders
  const matchedTracks = useMemo(() => {
    const targetBpm = 78 + (energy / 100) * 60; // 78 to 138 BPM

    return [...liveCatalog]
      .map((track) => {
        const g = track.genre.toLowerCase();
        const estBpm =
          g.includes('electronic') || g.includes('dance') || g.includes('k-pop')
            ? 128
            : g.includes('lo-fi') || g.includes('ambient') || g.includes('chill')
              ? 84
              : 108;
        const bpmDiff = Math.abs(estBpm - targetBpm) / 60;
        const isElec =
          g.includes('electronic') || g.includes('pop') || g.includes('hip-hop') ? 100 : 25;
        const texDiff = Math.abs(isElec - texture) / 100;
        return { track, score: bpmDiff * 0.55 + texDiff * 0.45 };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 6)
      .map((item) => item.track);
  }, [energy, texture, liveCatalog]);

  const handleStartRadio = () => {
    if (matchedTracks.length === 0) return;
    playTrack(matchedTracks[0], `Vibe Radio: ${vibeTitle}`, matchedTracks);
    setIsVibeTunerOpen(false);
    setIsNowPlayingOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsVibeTunerOpen(false)}
      className="fixed inset-0 z-[65] bg-black/75 flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] overflow-y-auto no-scrollbar rounded-t-2xl bg-[#121212] border-t border-white/10 p-5 pb-8 text-white shadow-2xl space-y-5"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#FF6B35]/15 text-[#FF6B35] flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[18px] font-bold text-white">Vibe Tuner</h2>
              <p className="text-[12px] text-[#aaaaaa]">Dial in your custom instant radio</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setIsVibeTunerOpen(false)}
            className="p-2 rounded-full text-[#aaaaaa] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sliders */}
        <div className="rounded-xl bg-[#181818] p-4 border border-white/[0.06] space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span className="text-[#aaaaaa]">Chill</span>
              <span className="text-white">Energy • {energy}%</span>
              <span className="text-[#aaaaaa]">Energetic</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={energy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              className="sona-range w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span className="text-[#aaaaaa]">Lo-Fi / Indie</span>
              <span className="text-white">Texture • {texture}%</span>
              <span className="text-[#aaaaaa]">Electronic</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={texture}
              onChange={(e) => setTexture(Number(e.target.value))}
              className="sona-range w-full"
            />
          </div>
        </div>

        {/* Live Matched Mix Preview */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-white">
              <Sparkles className="w-4 h-4 text-[#FF6B35]" /> {vibeTitle}
            </span>
            <span className="text-[11px] text-[#aaaaaa]">{matchedTracks.length} tracks ready</span>
          </div>

          <div className="space-y-1.5">
            {matchedTracks.slice(0, 4).map((track) => (
              <div
                key={track.id}
                className="flex items-center gap-3 p-1.5 rounded-lg bg-[#181818]"
              >
                <img
                  src={track.coverUrl}
                  alt={track.title}
                  className="w-10 h-10 rounded-[4px] object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-white truncate">{track.title}</p>
                  <p className="text-[11px] text-[#aaaaaa] truncate">
                    {track.artist} • {track.synth.bpm} BPM
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartRadio}
          className="w-full py-3 rounded-full bg-white text-[#030303] text-[14px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Play className="w-4 h-4 fill-current" />
          Start Vibe Radio
        </button>
      </motion.div>
    </motion.div>
  );
};
