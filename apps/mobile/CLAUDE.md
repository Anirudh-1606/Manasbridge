# Mobile App (React Native / Expo)

## Stack
- Expo SDK 52+ with Expo Router for navigation
- NativeWind for styling (Tailwind CSS for React Native)
- TanStack Query for API data fetching
- React Context for screening state
- expo-av or react-native-audio-api for audio
- expo-speech for TTS read-aloud

## Navigation Structure
- `app/(auth)/` — Login, OTP, Onboarding (6 screens)
- `app/(tabs)/` — Home, History, Self-Care, Profile
- `app/screening/` — Active screening, Results

## Component Patterns
- All components in `components/` directory
- Use functional components with hooks
- Every text-heavy screen must support voice read-aloud via expo-speech
- All touch targets ≥ 48dp
- Fonts ≥ 16sp

## Audio Pipeline (CRITICAL)
See `agent-docs/audio-pipeline.md` for details.
- Mic capture → downsample to 16kHz → Int16 PCM → base64 → WebSocket
- WebSocket receives 24kHz PCM base64 → decode → AudioContext playback
- Browser autoplay policy: must call audioContext.resume() in user gesture handler

## Design Tokens
- Background: #12081F (deep purple-black)
- Cards: #1E1133
- Accent: #7C4DBC (purple), #F4A261 (amber)
- Severity colors: #2EC4B6 (minimal), #F4A261 (mild), #E76F51 (moderate), #E63946 (severe)