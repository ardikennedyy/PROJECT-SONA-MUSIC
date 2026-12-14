import React from 'react';

interface EqualizerBarsProps {
  isPlaying: boolean;
  className?: string;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({ isPlaying, className = '' }) => {
  return (
    <span
      className={`inline-flex items-end gap-[2px] h-3.5 w-3.5 shrink-0 ${className}`}
      aria-label={isPlaying ? 'Now playing' : 'Paused'}
    >
      <span
        className={`w-[3px] h-full rounded-full bg-[#FF6B35] ${
          isPlaying ? 'eq-bar-1' : 'scale-y-[0.35]'
        }`}
      />
      <span
        className={`w-[3px] h-full rounded-full bg-[#FF6B35] ${
          isPlaying ? 'eq-bar-2' : 'scale-y-[0.65]'
        }`}
      />
      <span
        className={`w-[3px] h-full rounded-full bg-[#FF6B35] ${
          isPlaying ? 'eq-bar-3' : 'scale-y-[0.45]'
        }`}
      />
    </span>
  );
};
