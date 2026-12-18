import React from 'react';
import { motion } from 'framer-motion';
import { hexToRgba } from '../utils/colorExtractor';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/** Lightweight wrapper — avoids heavy IntersectionObserver overhead on mobile scroll. */
export const Reveal: React.FC<RevealProps> = ({ children, className }) => (
  <div className={className}>{children}</div>
);

interface StaggerRowProps {
  children: React.ReactNode;
  className?: string;
}

/** Lightweight horizontal row wrapper (0 animation jank during scroll). */
export const StaggerRow: React.FC<StaggerRowProps> = ({ children, className }) => (
  <div className={className}>{children}</div>
);

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => <div className={className}>{children}</div>;

interface PressableProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

/** Tactile button with lightweight active press feedback. */
export const Pressable: React.FC<PressableProps> = ({ children, onClick, className, ariaLabel }) => (
  <motion.button
    type="button"
    aria-label={ariaLabel}
    onClick={onClick}
    whileTap={{ scale: 0.96 }}
    transition={{ duration: 0.12 }}
    className={className}
  >
    {children}
  </motion.button>
);

/**
 * Zero-blur GPU-friendly ambient color wash using pure CSS radial-gradient.
 * Replaces 3 animated blur-[80px] layers for butter-smooth 60-120fps on mobile phones.
 */
export const AmbientOrbs: React.FC<{ color: string; className?: string }> = ({
  color,
  className = '',
}) => (
  <div
    aria-hidden="true"
    style={{
      background: `radial-gradient(ellipse 85% 65% at 15% 0%, ${hexToRgba(
        color,
        0.38
      )} 0%, transparent 65%), radial-gradient(ellipse 70% 55% at 92% 8%, rgba(255, 107, 53, 0.2) 0%, transparent 62%)`,
    }}
    className={`pointer-events-none absolute inset-x-0 top-0 z-0 h-[360px] transition-opacity duration-500 ${className}`}
  />
);

/** Shimmering placeholder block used while real songs load. */
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-xl ${className}`} />
);
