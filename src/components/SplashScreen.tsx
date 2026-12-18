import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

const WAVE_BARS = [
  { x: 14, y1: 25, y2: 39 },
  { x: 23, y1: 18, y2: 46 },
  { x: 32, y1: 13, y2: 51 },
  { x: 41, y1: 19, y2: 45 },
  { x: 50, y1: 25, y2: 39 },
];

/**
 * Ultra-lightweight, pure GPU-composited (transform + opacity only) splash screen.
 * Zero CSS filter:blur(), zero width/margin layout thrashing — runs at 60-120fps on any phone.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<'enter' | 'expand' | 'exit'>('enter');

  useEffect(() => {
    const tExpand = window.setTimeout(() => setStage('expand'), 420);
    const tExit = window.setTimeout(() => setStage('exit'), 1350);
    const tDone = window.setTimeout(() => onComplete(), 1650);

    return () => {
      window.clearTimeout(tExpand);
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  const isExpanded = stage === 'expand' || stage === 'exit';
  const isExiting = stage === 'exit';

  return (
    <div
      onClick={onComplete}
      aria-label="sona loading screen"
      style={{
        opacity: isExiting ? 0 : 1,
        transform: isExiting ? 'scale(1.03)' : 'scale(1)',
        transition: 'opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="fixed inset-0 h-[100dvh] z-[120] bg-[#08080b] flex items-center justify-center overflow-hidden select-none cursor-pointer will-change-[opacity,transform]"
    >
      {/* Pure CSS radial gradient glow (0px blur filter = zero mobile GPU lag) */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255,107,53,0.24) 0%, rgba(255,107,53,0.06) 35%, rgba(8,8,11,0) 65%)',
          transform: isExpanded ? 'scale(1.12)' : 'scale(0.92)',
          transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Pure transform-based center-to-side choreography (zero width/margin reflow!) */}
      <div className="relative z-10 flex items-center">
        {/* Orange Sona Logo Circle: starts optically centered, glides smoothly left */}
        <div
          style={{
            transform: isExpanded ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(58px, 0, 0) scale(1)',
            transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative shrink-0 w-[62px] h-[62px] rounded-full bg-[#FF6B35] flex items-center justify-center shadow-[0_10px_32px_rgba(255,107,53,0.42)] ring-1 ring-white/25 will-change-transform animate-[splashLogoIn_380ms_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <svg
            viewBox="0 0 64 64"
            className="w-[36px] h-[36px]"
            fill="none"
            aria-hidden="true"
          >
            {WAVE_BARS.map((bar, idx) => (
              <line
                key={idx}
                x1={bar.x}
                y1={bar.y1}
                x2={bar.x}
                y2={bar.y2}
                stroke="#ffffff"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
            ))}
          </svg>
        </div>

        {/* Wordmark "sona": glides smoothly out to the right using GPU transform + opacity only */}
        <div
          style={{
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded ? 'translate3d(0, 0, 0)' : 'translate3d(-18px, 0, 0)',
            transition:
              'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1) 70ms, transform 560ms cubic-bezier(0.22, 1, 0.36, 1) 40ms',
          }}
          className="ml-3.5 flex flex-col whitespace-nowrap will-change-[opacity,transform]"
        >
          <span className="font-display text-[42px] leading-[1] font-extrabold tracking-[-0.04em] text-white">
            sona
          </span>
          <span
            style={{
              opacity: isExpanded ? 0.62 : 0,
              transform: isExpanded ? 'translate3d(0, 0, 0)' : 'translate3d(0, 4px, 0)',
              transition:
                'opacity 400ms cubic-bezier(0.22, 1, 0.36, 1) 200ms, transform 400ms cubic-bezier(0.22, 1, 0.36, 1) 200ms',
            }}
            className="mt-1 text-[10px] font-medium uppercase tracking-[0.26em] text-white/80 pl-0.5"
          >
            Music Streaming
          </span>
        </div>
      </div>
    </div>
  );
};
