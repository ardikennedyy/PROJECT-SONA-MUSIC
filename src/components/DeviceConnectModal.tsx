import React from 'react';
import { motion } from 'framer-motion';
import { Check, Headphones, Laptop, Smartphone, Speaker, X } from 'lucide-react';
import { AUDIO_DEVICES } from '../data/mockData';
import { usePlayer } from '../context/PlayerContext';
import { AudioDevice } from '../types/music';
import { EqualizerBars } from './EqualizerBars';

function DeviceIcon({ type }: { type: AudioDevice['type'] }) {
  switch (type) {
    case 'headphones':
      return <Headphones className="w-5 h-5" />;
    case 'speaker':
      return <Speaker className="w-5 h-5" />;
    case 'laptop':
      return <Laptop className="w-5 h-5" />;
    default:
      return <Smartphone className="w-5 h-5" />;
  }
}

export const DeviceConnectModal: React.FC = () => {
  const { activeDevice, isPlaying, setActiveDevice, setIsDevicesOpen } = usePlayer();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setIsDevicesOpen(false)}
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end justify-center"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-[#121214] border-t border-white/[0.09] p-5 pb-8 text-white shadow-2xl"
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4" />

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[18px] font-extrabold text-white tracking-tight">
              Connect to a device
            </h2>
            <p className="text-[12px] text-[#A0A0A0]">sona AirLink • Seamless Handoff</p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            aria-label="Close device picker"
            onClick={() => setIsDevicesOpen(false)}
            className="w-9 h-9 rounded-full bg-[#1C1C1E] border border-white/[0.08] text-[#A0A0A0] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        <div className="space-y-2.5">
          {AUDIO_DEVICES.map((device) => {
            const isSelected = device.id === activeDevice.id;
            return (
              <motion.button
                key={device.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setActiveDevice(device);
                  setIsDevicesOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left ${
                  isSelected
                    ? 'bg-[#FF6B35]/[0.12] border-[#FF6B35]/40 text-white shadow-md'
                    : 'bg-[#1C1C1E] border-white/[0.06] text-white hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isSelected ? 'bg-[#FF6B35] text-white' : 'bg-[#2b2b2b] text-[#aaaaaa]'
                    }`}
                  >
                    <DeviceIcon type={device.type} />
                  </div>
                  <div>
                    <p
                      className={`text-[14px] ${
                        isSelected ? 'text-white font-bold' : 'text-white font-medium'
                      }`}
                    >
                      {device.name}
                    </p>
                    <p className="text-[12px] text-[#aaaaaa]">
                      {device.status}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <div className="flex items-center gap-2">
                    <EqualizerBars isPlaying={isPlaying} />
                    <Check className="w-5 h-5 text-[#FF6B35]" />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
};
