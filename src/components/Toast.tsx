import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlayer } from '../context/PlayerContext';

export const Toast: React.FC = () => {
  const { toastMessage } = usePlayer();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="fixed bottom-[152px] left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1C1C1E]/95 backdrop-blur-md border border-[#FF6B35]/30 text-white text-[12.5px] font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.65)] max-w-[calc(100vw-2rem)] truncate pointer-events-none"
        >
          <span className="w-2 h-2 rounded-full bg-[#FF6B35] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
