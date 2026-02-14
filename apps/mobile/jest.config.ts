import type { Config } from 'jest';

const config: Config = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|react-native-audio-api|react-native-quick-base64)',
  ],
  moduleNameMapper: {
    '^@manasbridge/shared$': '<rootDir>/../../packages/shared/src',
  },
};

export default config;
