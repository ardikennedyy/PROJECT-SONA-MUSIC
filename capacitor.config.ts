import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ardi.sonamusic',
  appName: 'sona',
  webDir: 'dist',
  server: {
    url: 'https://sona-music-flax.vercel.app',
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#08080b',
    allowMixedContent: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
