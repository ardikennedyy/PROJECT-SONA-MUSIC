import React from 'react';
import { motion } from 'framer-motion';
import { Compass, Home, Library } from 'lucide-react';
import { ActiveTab } from '../types/music';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const tabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string; fill?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Explore', icon: Compass },
    { id: 'library', label: 'Library', icon: Library },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      style={{ bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))' }}
      className="fixed left-3 right-3 max-w-[calc(28rem-1.5rem)] mx-auto z-50 pointer-events-none"
    >
      {/* Subtle warm sona ambient glow underneath the floating iOS dock */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -bottom-2 h-10 rounded-full bg-[#FF6B35]/20 blur-2xl"
      />

      {/* Floating iOS Translucent Pill Dock */}
      <div className="pointer-events-auto relative h-[64px] p-1.5 rounded-full bg-[#16161a]/75 backdrop-blur-2xl border border-white/[0.16] shadow-[0_12px_36px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-around gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 h-full min-w-[48px] rounded-full flex flex-col items-center justify-center transition-colors duration-200 select-none ${
                isActive ? 'text-white' : 'text-white/60 hover:text-white/90'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="ios-dock-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
                  className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_4px_14px_rgba(0,0,0,0.3)]"
                />
              )}

              <motion.span
                animate={isActive ? { y: -0.5, scale: 1.06 } : { y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                className="relative z-10 flex flex-col items-center justify-center"
              >
                <Icon
                  className={`w-[21px] h-[21px] transition-colors duration-200 ${
                    isActive
                      ? 'stroke-[2.1] text-white drop-shadow-[0_0_8px_rgba(255,107,53,0.65)]'
                      : 'stroke-[1.75]'
                  }`}
                  fill="none"
                />
                <span
                  className={`text-[11px] leading-none mt-1 tracking-tight transition-colors duration-200 ${
                    isActive ? 'font-bold text-white' : 'font-medium text-white/65'
                  }`}
                >
                  {tab.label}
                </span>
              </motion.span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
