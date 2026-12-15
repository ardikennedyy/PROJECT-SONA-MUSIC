import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

const WAVE_BARS = [
  { x: 14, y1: 25, y2: 39, delay: 0.14 },
  { x: 23, y1: 18, y2: 46, delay: 0.2 },
  { x: 32, y1: 13, y2: 51, delay: 0.26 },
  { x: 41, y1: 19, y2: 45, delay: 0.32 },
  { x: 50, y1: 25, y2: 39, delay: 0.38 },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const expandTimer = window.setTimeout(() => {
      setExpanded(true);
    }, 580);

    const exitTimer = window.setTimeout(() => {
      onComplete();
    }, 1950);

    return () => {
      window.clearTimeout(expandTimer);
      window.clearTimeout(exitTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      key="sona-splash"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.04,
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      }}
      onClick={onComplete}
      className="fixed inset-0 z-[120] bg-[#08080b] flex items-center justify-center overflow-hidden select-none cursor-pointer"
      aria-label="sona loading screen"
    >
      {/* Subtle Ambient Warm Orange Aura */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: expanded ? 0.32 : 0.22,
          scale: expanded ? 1.18 : 0.95,
        }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute w-[320px] h-[320px] rounded-full blur-[90px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255,107,53,0.75) 0%, rgba(255,107,53,0.18) 48%, rgba(8,8,11,0) 75%)',
        }}
      />

      {/* Centered Logo -> Horizontal Smooth Reveal of "sona" */}
      <div className="relative z-10 flex items-center justify-center">
        {/* Stage 1: Orange Sona Audio-Wave Logo */}
        <motion.div
          initial={{ scale: 0.55, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            type: 'spring',
            stiffness: 320,
            damping: 24,
            mass: 0.85,
          }}
          className="relative shrink-0 w-[64px] h-[64px] rounded-full bg-[#FF6B35] flex items-center justify-center shadow-[0_12px_40px_rgba(255,107,53,0.45)] ring-1 ring-white/25"
        >
          {/* Expanding subtle pulse ring */}
          <motion.span
            initial={{ scale: 0.9, opacity: 0.65 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#FF6B35]/70"
          />

          <svg
            viewBox="0 0 64 64"
            className="w-[38px] h-[38px] overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            {WAVE_BARS.map((bar, idx) => (
              <motion.line
                key={idx}
                x1={bar.x}
                y1={bar.y1}
                x2={bar.x}
                y2={bar.y2}
                stroke="#ffffff"
                strokeWidth="4.6"
                strokeLinecap="round"
                initial={{ scaleY: 0.25, opacity: 0 }}
                animate={{ scaleY: [0.25, 1.12, 1], opacity: 1 }}
                transition={{
                  duration: 0.55,
                  delay: bar.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: `${bar.x}px 32px` }}
              />
            ))}
          </svg>
        </motion.div>

        {/* Stage 2: Smooth Horizontal Reveal of Wordmark "sona" */}
        <motion.div
          initial={{ width: 0, marginLeft: 0, opacity: 0 }}
          animate={
            expanded
              ? { width: 'auto', marginLeft: 16, opacity: 1 }
              : { width: 0, marginLeft: 0, opacity: 0 }
          }
          transition={{
            duration: 0.68,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="overflow-hidden flex flex-col justify-center"
        >
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={
              expanded
                ? { x: 0, opacity: 1 }
                : { x: -20, opacity: 0 }
            }
            transition={{
              duration: 0.62,
              delay: expanded ? 0.06 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col pr-1 whitespace-nowrap"
          >
            <span className="font-display text-[44px] leading-[1] font-extrabold tracking-[-0.04em] text-white">
              sona
            </span>
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={expanded ? { opacity: 0.6, y: 0 } : { opacity: 0, y: 4 }}
              transition={{
                duration: 0.45,
                delay: expanded ? 0.26 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-1 text-[10px] font-medium uppercase tracking-[0.26em] text-white/80 pl-0.5"
            >
              Music Streaming
            </motion.span>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};
