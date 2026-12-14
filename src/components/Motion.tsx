import React from 'react';
import { motion } from 'framer-motion';
import { hexToRgba } from '../utils/colorExtractor';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/** Fades & slides content up when it scrolls into view (once). */
export const Reveal: React.FC<RevealProps> = ({ children, delay = 0, y = 22, className }) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '0px 0px -40px 0px' }}
    transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

interface StaggerRowProps {
  children: React.ReactNode;
  className?: string;
}

const rowVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.94 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 320, damping: 26 },
  },
};

/** Container that staggers the entrance of its <StaggerItem> children. */
export const StaggerRow: React.FC<StaggerRowProps> = ({ children, className }) => (
  <motion.div
    variants={rowVariants}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, margin: '0px 0px -30px 0px' }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <motion.div variants={itemVariants} className={className}>
    {children}
  </motion.div>
);

interface PressableProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

/** Card button with lift on hover and squish on press. */
export const Pressable: React.FC<PressableProps> = ({ children, onClick, className, ariaLabel }) => (
  <motion.button
    type="button"
    aria-label={ariaLabel}
    onClick={onClick}
    whileHover={{ y: -4 }}
    whileTap={{ scale: 0.95 }}
    transition={{ type: 'spring', stiffness: 400, damping: 22 }}
    className={className}
  >
    {children}
  </motion.button>
);

/** Soft floating colour orbs that follow the playing song's colour. */
export const AmbientOrbs: React.FC<{ color: string; className?: string }> = ({
  color,
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-x-0 top-0 z-0 h-[420px] overflow-hidden ${className}`}
  >
    <div
      style={{ background: hexToRgba(color, 0.5) }}
      className="orb-a absolute -top-16 -left-12 w-64 h-64 rounded-full blur-[70px] transition-colors duration-1000"
    />
    <div
      style={{ background: 'rgba(255, 107, 53, 0.28)' }}
      className="orb-b absolute top-6 -right-16 w-60 h-60 rounded-full blur-[80px]"
    />
    <div
      style={{ background: hexToRgba(color, 0.3) }}
      className="orb-c absolute top-44 left-24 w-52 h-52 rounded-full blur-[80px] transition-colors duration-1000"
    />
    <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#08080b]" />
  </div>
);

/** Shimmering placeholder block used while real songs load. */
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-xl ${className}`} />
);
