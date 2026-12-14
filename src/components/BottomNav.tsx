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
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-50 bg-[#121212] border-t border-white/[0.08]"
    >
      <div className="relative h-[64px] flex items-center justify-around px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center flex-1 min-w-[48px] min-h-[48px] transition-colors duration-200 ${
                isActive ? 'text-[#FF6B35]' : 'text-[#A0A0A0] hover:text-white/85'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-glow"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute top-0 h-[3px] w-9 rounded-b-full bg-[#FF6B35] shadow-[0_2px_12px_rgba(255,107,53,0.8)]"
                />
              )}
              <motion.span
                animate={isActive ? { y: -1, scale: 1.12 } : { y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                className="flex flex-col items-center"
              >
                <Icon
                  className={`w-6 h-6 transition-colors duration-200 ${
                    isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'
                  }`}
                  fill={isActive ? 'currentColor' : 'none'}
                />
              </motion.span>
              <span
                className={`text-[11.5px] leading-none mt-1.5 transition-colors duration-200 ${
                  isActive ? 'font-bold text-[#FF6B35]' : 'font-medium text-[#A0A0A0]'
                }`}
              >
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
