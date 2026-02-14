# EPIC 6: Mobile App Screens & UX — Implementation Plan

## Context

EPIC 6 builds all React Native screens for ManasBridge: onboarding, home with mic button, live screening UI, results display, history with mood chart, and profile management. The voice pipeline (EPIC 3) and shared scoring engine (EPIC 4) are already built. The screening persistence API (EPIC 5) is NOT yet built, so screens will use mock data via TanStack Query hooks that can swap to real endpoints later.

**What exists today:**
- `app/_layout.tsx` — minimal Expo Router Stack with dark theme
- `app/index.tsx` — placeholder "ManasBridge" text
- `lib/gemini-live.ts` — full GeminiLiveClient (WebSocket, events, reconnect)
- `lib/audio-capture.ts` — mic capture with 16kHz downsampling
- `lib/audio-playback.ts` — 24kHz PCM playback with queue
- `lib/audio-utils.ts` — audio format conversion utilities
- `packages/shared/` — all types (`Screening`, `User`, `Severity`, etc.), scoring functions, `SEVERITY_CONFIG`, `HELPLINES`, `DEFAULT_AUDIO_CONFIG`
- Backend auth (`POST /auth/verify-otp`) and users (`GET/PUT /users/me`) endpoints
- NativeWind listed in `package.json` but NOT configured (no tailwind.config, babel.config, metro.config, global.css)

---

## Final File Structure

```
apps/mobile/
├── tailwind.config.js                 # NEW
├── babel.config.js                    # NEW
├── metro.config.js                    # NEW
├── global.css                         # NEW
├── nativewind-env.d.ts                # NEW
├── constants/
│   └── theme.ts                       # NEW — design tokens
├── lib/
│   ├── api-client.ts                  # NEW — fetch + JWT wrapper
│   ├── storage.ts                     # NEW — AsyncStorage typed wrapper
│   ├── mock-data.ts                   # NEW — mock screenings for dev
│   └── i18n/
│       └── translations.ts            # NEW — Record<Language, string> maps
├── contexts/
│   ├── AuthContext.tsx                 # NEW — token + user state
│   ├── LanguageContext.tsx             # NEW — language selection
│   └── ScreeningContext.tsx            # NEW — screening state machine
├── hooks/
│   ├── useAuth.ts                     # NEW
│   ├── useLanguage.ts                 # NEW
│   ├── useTranslation.ts             # NEW
│   ├── useApi.ts                      # NEW — TanStack Query hooks
│   ├── useVoicePipeline.ts            # NEW — bridges lib/ into React
│   └── useScreening.ts               # NEW
├── components/
│   ├── VoiceMicButton.tsx             # NEW — animated mic (idle/recording/processing)
│   ├── SeverityBadge.tsx              # NEW — color-coded pill from SEVERITY_CONFIG
│   ├── VoiceReadAloud.tsx             # NEW — speaker icon + expo-speech TTS
│   ├── CrisisBanner.tsx               # NEW — red banner + helplines
│   ├── TranscriptBubble.tsx           # NEW — chat bubble (user green, AI purple)
│   ├── ScreeningProgress.tsx          # NEW — progress bar (Q3/9)
│   ├── OnboardingStep.tsx             # NEW — step wrapper with progress dots
│   ├── PhoneInput.tsx                 # NEW — +91 prefix, 10-digit input
│   ├── MoodTrendChart.tsx             # NEW — line chart with severity colors
│   └── ScreeningHistoryCard.tsx       # NEW — history list card
├── app/
│   ├── _layout.tsx                    # MODIFY — providers, global.css import
│   ├── index.tsx                      # MODIFY — auth-aware redirect
│   ├── (auth)/
│   │   ├── _layout.tsx                # NEW — Stack for onboarding
│   │   ├── language-select.tsx        # NEW
│   │   ├── phone-verify.tsx           # NEW
│   │   ├── profile-basic.tsx          # NEW
│   │   ├── emergency-contact.tsx      # NEW
│   │   ├── asha-link.tsx              # NEW
│   │   └── consent.tsx                # NEW
│   ├── (tabs)/
│   │   ├── _layout.tsx                # NEW — bottom tab navigator
│   │   ├── index.tsx                  # NEW — home with mic button
│   │   ├── history.tsx                # NEW — screening list + chart
│   │   ├── self-care.tsx              # NEW — placeholder for EPIC 11
│   │   └── profile.tsx                # NEW — settings, contacts, data
│   └── screening/
│       ├── _layout.tsx                # NEW — Stack, ScreeningProvider
│       ├── active.tsx                 # NEW — live transcript + mic
│       └── results.tsx                # NEW — severity badge + actions
└── app.json                           # MODIFY — Firebase plugin
```

**~40 new files, ~4 modified files**

---

## Phase 1: NativeWind + Design System

### Files

| File | Action | Purpose |
|------|--------|---------|
| `tailwind.config.js` | CREATE | Tailwind v3 config with custom colors (background, card, accent, severity colors) |
| `babel.config.js` | CREATE | `babel-preset-expo` + `nativewind/babel` |
| `metro.config.js` | CREATE | `@expo/metro-config` + `withNativeWind` wrapper |
| `global.css` | CREATE | `@tailwind base/components/utilities` directives |
| `nativewind-env.d.ts` | CREATE | `/// <reference types="nativewind/types" />` |
| `constants/theme.ts` | CREATE | `COLORS`, `SPACING`, `getSeverityColor()` — reads from `SEVERITY_CONFIG` |
| `app/_layout.tsx` | MODIFY | Add `import '../global.css'`, wrap in `SafeAreaProvider` |

### Verification
- `npx tsc --noEmit` — zero errors
- `npx expo start` — Metro bundles without NativeWind errors
- Confirm `className` prop works on a `<View>`

---

## Phase 2: Core Infrastructure

### New Dependencies
```
@react-native-async-storage/async-storage
@react-native-firebase/app
@react-native-firebase/auth
expo-haptics
expo-linking
```

### Files

| File | Action | Purpose |
|------|--------|---------|
| `lib/storage.ts` | CREATE | Typed AsyncStorage wrapper (keys: `auth_token`, `refresh_token`, `user_data`, `language`, `onboarding_complete`) |
| `lib/api-client.ts` | CREATE | Fetch wrapper: auto-attaches JWT, handles 401 → token refresh, retry |
| `lib/mock-data.ts` | CREATE | `createMockScreening()`, `createMockScreeningHistory(n)`, `mockSubmitScreening()` — typed with `Screening` from shared |
| `lib/i18n/translations.ts` | CREATE | All UI strings as `Record<string, Record<Language, string>>` following `SEVERITY_CONFIG` pattern |
| `contexts/LanguageContext.tsx` | CREATE | `language`, `setLanguage()`, persists to AsyncStorage |
| `contexts/AuthContext.tsx` | CREATE | `user`, `accessToken`, `isAuthenticated`, `isLoading`, `login(firebaseIdToken)`, `logout()` |
| `hooks/useAuth.ts` | CREATE | `useContext(AuthContext)` shorthand |
| `hooks/useLanguage.ts` | CREATE | `useContext(LanguageContext)` shorthand |
| `hooks/useTranslation.ts` | CREATE | `t(key)` lookup using user's language, English fallback |
| `hooks/useApi.ts` | CREATE | TanStack Query hooks: `useUserProfile()`, `useUpdateProfile()`, `useScreeningHistory()`, `useSubmitScreening()` — screening hooks use mock data for now |

### Key Decisions
- **Auth flow**: Firebase client SDK sends OTP → gets ID token → mobile calls `POST /auth/verify-otp` → gets JWT. Since Firebase requires a dev build (not Expo Go), include a `__DEV__` skip mode.
- **Screening mock data**: `useScreeningHistory()` returns `createMockScreeningHistory(5)` until EPIC 5 ships. Same `useQuery` shape so swap is a one-line change.

### Verification
- `npx tsc --noEmit` — zero errors
- Unit test `api-client.ts` with mocked fetch
- Unit test `storage.ts` with mocked AsyncStorage

---

## Phase 3: Navigation Structure

### Files

| File | Action | Purpose |
|------|--------|---------|
| `app/_layout.tsx` | MODIFY | Provider tree: `SafeAreaProvider` → `LanguageProvider` → `AuthProvider` → `QueryClientProvider` → `Stack` |
| `app/index.tsx` | MODIFY | Auth-aware redirect: loading splash → `(auth)/language-select` or `(tabs)` |
| `app/(auth)/_layout.tsx` | CREATE | Stack navigator for 6 onboarding steps, no header |
| `app/(tabs)/_layout.tsx` | CREATE | Bottom tabs: Home, History, Self-Care, Profile. Tab bar: `bg-[#1E1133]`, active: `#7C4DBC` |
| `app/screening/_layout.tsx` | CREATE | Stack navigator, wraps in `ScreeningProvider`, hides tab bar |

### Tab Configuration
- Home (`index`): house icon, localized label
- History: clock icon
- Self-Care: heart icon
- Profile: person icon
- All tab labels min 12sp, icons from `@expo/vector-icons` (bundled with Expo)

### Verification
- App loads → splash → redirects to language select (no auth)
- Tab bar visible on authenticated screens, hidden during screening

---

## Phase 4: Reusable Components

### Files

| Component | Key Props | Notes |
|-----------|-----------|-------|
| `OnboardingStep.tsx` | `step`, `totalSteps`, `title`, `children`, `onNext`, `onBack` | Progress dots, VoiceReadAloud on title, 48dp action buttons |
| `VoiceMicButton.tsx` | `state: 'idle'\|'recording'\|'processing'\|'disabled'`, `onPress`, `size` | Reanimated pulse animation, haptic on press, 120dp default size |
| `SeverityBadge.tsx` | `severity`, `language`, `size` | Reads `SEVERITY_CONFIG[severity].color` and `.label[language]` |
| `VoiceReadAloud.tsx` | `text`, `language`, `autoPlay?` | `expo-speech` with locale map: te→te-IN, hi→hi-IN, ta→ta-IN, en→en-IN |
| `CrisisBanner.tsx` | `language`, `onCallHelpline` | Red `#E63946` banner, renders all 3 `HELPLINES`, tappable phone buttons |
| `TranscriptBubble.tsx` | `text`, `isUser`, `timestamp?` | User: right-aligned green tint. AI: left-aligned purple tint. Min 16sp |
| `ScreeningProgress.tsx` | `currentQuestion`, `totalQuestions`, `screeningType` | Segmented bar, "Q{n}/{total}" label |
| `PhoneInput.tsx` | `value`, `onChangeText`, `label`, `error?` | +91 prefix badge, 10-digit numeric, 48dp height |
| `MoodTrendChart.tsx` | `screenings`, `language` | Line chart using `react-native-chart-kit`. Placeholder until Phase 9 |
| `ScreeningHistoryCard.tsx` | `screening`, `language`, `onPress` | Card: date, type badge, SeverityBadge, duration. `bg-[#1E1133]` |

### Reuse from shared package
- `SEVERITY_CONFIG` → `SeverityBadge`, `results.tsx`
- `HELPLINES` → `CrisisBanner`, `self-care.tsx`
- `getQuestionCount()` → `ScreeningProgress`
- All types (`Screening`, `Severity`, `Language`, etc.) used throughout

### Verification
- `npx tsc --noEmit` — zero errors
- Each component renders in isolation

---

## Phase 5: Auth/Onboarding Flow (6 screens)

| Screen | Step | Key UX |
|--------|------|--------|
| `language-select.tsx` | 1/6 | 4 large buttons (72dp+) showing language in its script. On press: plays greeting via `expo-speech`, sets language, navigates to phone-verify |
| `phone-verify.tsx` | 2/6 | `PhoneInput` + "Send OTP" → Firebase `signInWithPhoneNumber`. OTP: 6 individual digit boxes. On verify: `authContext.login(idToken)`. Dev skip mode for `__DEV__` |
| `profile-basic.tsx` | 3/6 | Name, age inputs + 3 large gender cards (male/female/other). District + state inputs. Calls `PUT /users/me` |
| `emergency-contact.tsx` | 4/6 | `PhoneInput` with explanation ("This person will be contacted if you need help"). Voice read-aloud. Skip option |
| `asha-link.tsx` | 5/6 | Optional `PhoneInput` for ASHA worker. Both "Next" and "Skip" buttons. Calls `PUT /users/me/asha-worker` |
| `consent.tsx` | 6/6 | Consent text in user's language, auto-read via VoiceReadAloud. "I Agree" button (56dp). Sets `onboarding_complete` → navigates to `(tabs)` |

All screens wrapped in `OnboardingStep`.

### Verification
- Complete flow: language → phone (dev skip) → profile → contacts → consent → home
- Language persists across restarts
- Voice read-aloud works per language

---

## Phase 6: Tab Screens (Home, Self-Care, Profile)

### `(tabs)/index.tsx` — Home Screen
1. Greeting: "Namaskaram, {name}!" in user language + VoiceReadAloud
2. Large `VoiceMicButton` (120dp, centered) + "Tap to talk" label → navigates to `screening/active`
3. Last screening card (conditional): date, `SeverityBadge`, "View Details" — or "Take your first wellness check"
4. Quick links: "History" tab link + "Talk to Someone" (dials Tele-MANAS 14416 via `expo-linking`)
5. Self-care teaser card

### `(tabs)/self-care.tsx` — Placeholder
- Title + "Coming soon" message
- 3 helplines from `HELPLINES` (tappable to call)
- Simple breathing exercise prompt with VoiceReadAloud

### `(tabs)/profile.tsx` — Settings
- User info card (name, age, gender, district) with edit
- Language preference (modal picker with 4 options)
- Emergency contact (inline edit with PhoneInput)
- ASHA worker link (inline edit)
- "Delete all my data" red button with confirmation dialog
- App version info

### Verification
- Home greeting shows correct language
- Mic button navigates to screening
- Profile edits persist

---

## Phase 7: Voice Pipeline Hook + Screening Context

### `hooks/useVoicePipeline.ts`
Bridges `GeminiLiveClient`, `AudioCapture`, `AudioPlayback` into React:
```
Returns: { connectionState, isRecording, transcripts[], error }
Actions: { connect(systemPrompt), disconnect, startRecording, stopRecording }
```
Wiring: `capture.on('audioChunk') → gemini.sendAudio()`, `gemini.on('audioChunk') → playback.enqueueChunk()`, `gemini.on('transcript') → append to state`, `gemini.on('interrupted') → playback.interrupt()`

### `contexts/ScreeningContext.tsx`
State machine: `IDLE → GREETING → WARM_UP → SCREENING_ACTIVE → SCORING → RESULTS` with `CRISIS` branch.

Provides: `screeningState`, `screeningType`, `currentQuestion`, `totalQuestions`, `transcripts`, `result`, `safetyFlag`, `sessionDuration`, `startScreening()`, `endScreening()`

Watches transcripts for:
1. `###SCREENING_RESULT###` JSON markers → parse + `validateScreeningResult()` → RESULTS
2. Crisis keywords → `detectSafetyFlag()` → CRISIS (halt immediately)

### Verification
- Unit test state machine transitions
- Unit test safety flag detection triggers CRISIS
- Unit test voice pipeline event wiring with mocked lib classes

---

## Phase 8: Screening Screens

### `screening/active.tsx`
1. Header: back (with exit confirmation), timer, connection dot (green/yellow/red)
2. `CrisisBanner` (conditional, when `safetyFlag === true`)
3. `ScreeningProgress` (when state is `SCREENING_ACTIVE`)
4. ScrollView of `TranscriptBubble` components (auto-scrolls)
5. `VoiceMicButton` at bottom (idle/recording/processing/disabled based on state)

Lifecycle: mount → `startScreening()` → connect pipeline → on `RESULTS` → navigate to `results`

### `screening/results.tsx`
1. "Your Wellness Check" + VoiceReadAloud
2. Large `SeverityBadge`
3. Qualitative severity bar (NOT raw score — per spec)
4. Localized description from `SEVERITY_CONFIG[severity].description[language]`
5. Action button by `recommended_action`:
   - `self_care` → "View Self-Care Tips" → self-care tab
   - `tele_manas` → "Talk to Counselor" → dial 14416
   - `urgent_referral` → "Connect to Help Now" → dial Tele-MANAS
   - `emergency` → all 3 helplines with "Call Now" buttons
6. ASHA notification status (if `asha_worker_phone` set)
7. Re-screen suggestion: "{rescreenDays} days"
8. "Done" → home

If `safetyFlag === true`: helplines dominate the screen, severity badge de-emphasized.

### Verification
- Transcript bubbles render with mock data
- Crisis banner appears on safety flag
- Results show correct action button per severity
- All text has VoiceReadAloud

---

## Phase 9: History Screen + Chart

### New dependency: `react-native-chart-kit` + `react-native-svg`

### `components/MoodTrendChart.tsx` — Full implementation
Line chart: X = dates (DD/MM), Y = score, data points colored by severity, dark theme.

### `(tabs)/history.tsx`
1. "Your History" + VoiceReadAloud
2. `MoodTrendChart` at top
3. FlatList of `ScreeningHistoryCard` (newest first)
4. Empty state: "No wellness checks yet" + mic button shortcut

### Verification
- Chart renders with 5+ mock screenings
- Empty state when no data
- Cards show correct severity badges

---

## Phase 10: Integration & Polish

- Integration tests for: auth flow, screening flow, safety flow, history
- Accessibility: all targets >= 48dp, all text >= 16sp, contrast >= 4.5:1
- `KeyboardAvoidingView` on input screens
- Loading skeletons for data fetches
- Error states with localized retry
- Haptic feedback on mic button
- `app.json` — add Firebase plugin
- `npx tsc --noEmit` + `npm run lint` — zero errors

---

## Phase Dependency Graph

```
Phase 1 (NativeWind)
    ↓
Phase 2 (Infrastructure)
    ↓
Phase 3 (Navigation)
    ↓
Phase 4 (Components)
    ↓
    ├── Phase 5 (Auth Flow)
    ├── Phase 6 (Tab Screens)
    └── Phase 7 (Voice Pipeline)
         ↓
    Phase 8 (Screening Screens)  ← needs 5 + 6 + 7
         ↓
    Phase 9 (History + Charts)
         ↓
    Phase 10 (Polish)
```

Phases 5, 6, 7 are parallelizable after Phase 4.

---

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| NativeWind v4 config issues | Fall back to `StyleSheet.create()` + `constants/theme.ts` |
| Firebase needs dev build (no Expo Go) | `__DEV__` auth skip mode for development |
| EPIC 5 screening API not built | Mock data hooks with same interface — one-line swap |
| `react-native-chart-kit` TS/render issues | Fallback to simple custom SVG chart |
| expo-speech quality for Indian languages | Test on budget Android, provide recorded audio fallback for critical text |
