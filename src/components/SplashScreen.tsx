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
 * Ultra-lightweight, collision-free GPU-only (transform + opacity) splash screen.
 * Stage 1 ('logo'): Orange sona icon pops in cleanly at exact center.
 * Stage 2 ('expand'): Icon glides smoothly left while "sona" reveals to the right (zero overlap).
 * Stage 3 ('exit'): Smooth fade out into Home.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<'init' | 'logo' | 'expand' | 'exit'>('init');

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setStage('logo'));
    const tExpand = window.setTimeout(() => setStage('expand'), 460);
    const tExit = window.setTimeout(() => setStage('exit'), 1380);
    const tDone = window.setTimeout(() => onComplete(), 1660);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(tExpand);
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  const isLogoVisible = stage !== 'init';
  const isExpanded = stage === 'expand' || stage === 'exit';
  const isExiting = stage === 'exit';

  return (
    <div
      onClick={onComplete}
      aria-label="sona loading screen"
      style={{
        opacity: isExiting ? 0 : 1,
        transform: isExiting ? 'scale(1.02)' : 'scale(1)',
        transition:
          'opacity 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="fixed inset-0 h-[100dvh] z-[120] bg-[#08080b] flex items-center justify-center overflow-hidden select-none cursor-pointer will-change-[opacity,transform]"
    >
      {/* Pure CSS radial ambient glow (0px blur filter = zero mobile GPU lag) */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255,107,53,0.22) 0%, rgba(255,107,53,0.06) 36%, rgba(8,8,11,0) 64%)',
          transform: isExpanded ? 'scale(1.12)' : 'scale(0.92)',
          transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Centered Logo + Wordmark Row — pure transition (no keyframe transform conflict!) */}
      <div className="relative z-10 flex items-center gap-3.5">
        {/* Orange Sona Logo Circle: starts optically centered (+58px), glides cleanly to 0px */}
        <div
          style={{
            opacity: isLogoVisible ? 1 : 0,
            transform: !isLogoVisible
              ? 'translate3d(58px, 0, 0) scale(0.75)'
              : isExpanded
                ? 'translate3d(0, 0, 0) scale(1)'
                : 'translate3d(58px, 0, 0) scale(1)',
            transition: isExpanded
              ? 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease-out'
              : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out',
          }}
          className="relative shrink-0 w-[62px] h-[62px] rounded-full bg-[#FF6B35] flex items-center justify-center shadow-[0_10px_30px_rgba(255,107,53,0.42)] ring-1 ring-white/25 will-change-[transform,opacity]"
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

        {/* Wordmark "sona": appears cleanly to the right with 14px gap (never overlaps logo) */}
        <div
          style={{
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded ? 'translate3d(0, 0, 0)' : 'translate3d(-14px, 0, 0)',
            transition:
              'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1) 110ms, transform 520ms cubic-bezier(0.22, 1, 0.36, 1) 60ms',
          }}
          className="flex flex-col whitespace-nowrap will-change-[opacity,transform]"
        >
          <span className="font-display text-[42px] leading-[1] font-extrabold tracking-[-0.04em] text-white">
            sona
          </span>
          <span
            style={{
              opacity: isExpanded ? 0.62 : 0,
              transform: isExpanded ? 'translate3d(0, 0, 0)' : 'translate3d(0, 4px, 0)',
              transition:
                'opacity 380ms cubic-bezier(0.22, 1, 0.36, 1) 220ms, transform 380ms cubic-bezier(0.22, 1, 0.36, 1) 220ms',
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
