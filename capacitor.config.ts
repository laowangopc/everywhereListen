import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.storywalkman.app',
  appName: '故事随身听',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#f4f8f6',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#f4f8f6',
      style: 'LIGHT',
    },
  },
};

export default config;
