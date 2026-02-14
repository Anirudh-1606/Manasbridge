# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

Voice-first AI mental health screening app for rural India. Uses Gemini Live API for real-time voice conversation to conduct PHQ-9/GAD-7 clinical screenings in Telugu, Hindi, Tamil, English. Scores severity, triages to care, alerts ASHA community health workers.

## Project Status

Pre-implementation monorepo. Specs, agent docs, and tooling are scaffolded. No source code exists yet. Start with `specs/EPICS.md` for the implementation roadmap (13 epics, dependency graph included).

## Tech Stack

- **Mobile**: React Native (Expo 52+) with Expo Router, NativeWind, TanStack Query
- **Backend**: NestJS 10+ with Mongoose ODM, MongoDB Atlas
- **Voice AI**: Gemini 2.5 Flash Native Audio via Live API (WebSocket)
- **Auth**: Firebase Phone Auth (OTP — no email, rural users)
- **SMS**: MSG91 for ASHA worker alerts (SMS-only, no app)
- **Monorepo**: Turborepo with npm workspaces

## Key Commands

```bash
npm run dev                    # Start both mobile and backend
cd apps/mobile && npx expo start          # Start mobile only
cd apps/backend && npm run start:dev      # Start backend only
npm run lint                   # Lint all packages
npm run typecheck              # TypeScript check all packages
npm run test                   # Run all tests (avoid — use single file)
cd apps/backend && npm run test -- --testPathPattern=<module>  # Single backend test
cd packages/shared && npm test -- --testPathPattern=scoring    # Single shared test
```

## Monorepo Structure

- `apps/mobile/` — React Native Expo app (see `apps/mobile/CLAUDE.md`)
- `apps/backend/` — NestJS API server (see `apps/backend/CLAUDE.md`)
- `packages/shared/` — Shared types, scoring constants, severity config

## Hooks & Permissions

Configured in `.claude/settings.json`:
- **Pre-tool hook**: Blocks `Edit`/`Write` on `main` branch — must use feature branches
- **Post-tool hook**: Runs `tsc --noEmit` after every `.ts`/`.tsx` edit — fixes must compile
- **Denied**: Reading `.env` files, `rm -rf`

## Agent Docs (Read Before Touching a Feature)

- Gemini Live API integration → `agent-docs/gemini-live-api.md`
- PHQ-9/GAD-7 screening logic → `agent-docs/screening-protocol.md`
- Audio capture/playback pipeline → `agent-docs/audio-pipeline.md`
- MongoDB schemas → `agent-docs/database-schema.md`
- Cultural idiom mapping → `agent-docs/cultural-idioms.md`
- Safety/crisis protocol → `agent-docs/safety-protocol.md`
- System architecture → `agent-docs/architecture.md`

## Specs

- Full product spec: `specs/SPEC.md`
- Demo spec: `specs/DEMO_SPEC.md`
- Epic breakdown: `specs/EPICS.md`

## Architecture: Cross-Cutting Patterns

### Screening State Machine

```
IDLE → GREETING → WARM_UP → SCREENING_ACTIVE → SCORING → RESULTS
                                 ↓ (Q9 ≥ 1 or crisis keyword)
                              CRISIS → HALT (provide helplines, alert ASHA)
```

The AI selects PHQ-9, GAD-7, or both based on warm-up conversation — users never choose the screening type. If CRISIS triggers, screening halts immediately; remaining questions are never asked.

### Event-Driven Referral Pipeline

Backend uses NestJS EventEmitter for post-screening side effects:
- `screening.created` → auto-creates referral + sends ASHA SMS if severity >= moderate
- `user.worsening` → alerts ASHA if 3+ consecutive screenings show worsening severity

This is the core triage-to-care data flow:
```
Mobile → POST /screenings → Backend re-validates scores → saves Screening
  → emits screening.created
  → Referral service creates Referral record
  → Alerts service sends ASHA worker SMS (<60 seconds)
  → If safety_flag: also SMS emergency contact
```

### Two-Pass Scoring (Resilience Pattern)

Gemini in audio mode may not reliably output structured JSON — it may try to "speak" the JSON aloud. Design for:
1. **Primary**: Parse `###SCREENING_RESULT###` JSON markers from Gemini transcript
2. **Fallback**: Send full transcript to Gemini text API (`gemini-2.5-flash`) with scoring-only prompt

### Shared Scoring Contract

`packages/shared/constants/scoring.ts` is the single source of truth for all scoring logic. Both mobile and backend import from here. Pure functions, no dependencies — intentionally boring to ensure testability.

- **PHQ-9**: 9 questions, 0-3 each, 0-27 total. Thresholds: 0-4 minimal, 5-9 mild, 10-14 moderate, 15-19 moderately severe, 20-27 severe
- **GAD-7**: 7 questions, 0-3 each, 0-21 total. Thresholds: 0-4 minimal, 5-9 mild, 10-14 moderate, 15-21 severe

### API Response Shape

All backend endpoints return: `{ success: boolean, data?: T, message?: string, error?: string }`

## Safety Protocol (CRITICAL — Read Before Any Screening Work)

**Full details in `agent-docs/safety-protocol.md`. These rules are non-negotiable:**

1. PHQ-9 Q9 score >= 1 → IMMEDIATE safety protocol, regardless of total score
2. Crisis keywords in any language → IMMEDIATE safety protocol
3. Safety flag is **IMMUTABLE** — never deleted, even if user requests data deletion
4. ASHA worker + emergency contact notified via SMS within **60 seconds**
5. Screening HALTS — never continue questions after safety trigger
6. False positives acceptable. **False negatives are NOT.**
7. 100% test coverage required — test every keyword in every language

Crisis helplines (must be available offline):
- Vandrevala Foundation: 1860-2662-345
- iCall: 9152987821
- Tele-MANAS: 14416

## Audio Pipeline (Common Bug Source)

Audio format mismatch is the #1 source of garbled audio bugs:
- **Mic captures**: 44.1kHz or 48kHz Float32 (native)
- **Gemini input**: 16kHz 16-bit signed integer mono PCM (base64)
- **Gemini output**: 24kHz 16-bit signed integer mono PCM (base64)

Must downsample Float32 → Int16 at 16kHz before sending. Downsampling algorithm in `agent-docs/gemini-live-api.md`. Playback AudioContext must use `sampleRate: 24000`.

## Code Style

- TypeScript strict mode everywhere
- ES modules (import/export), never CommonJS
- Prefer named exports over default exports
- Prefer interfaces over types for object shapes
- Use `class-validator` decorators for DTOs in backend
- Use functional components with hooks in mobile
- NativeWind (Tailwind CSS) for mobile styling

## Testing

- Always run single test files, NOT the full suite
- 100% coverage required for: scoring logic (`packages/shared/`) and safety flag detection
- Test every severity boundary value (4→5, 9→10, 14→15, 19→20)
- Mock Firebase Admin SDK in tests (never call real Firebase)

## Git Workflow

- Feature branches: `git checkout -b feat/epic-3-voice-pipeline`
- Commit format: `feat(voice): add Gemini WebSocket client`
- Run typecheck before committing
- Never commit to main directly (hook-enforced)

## What NOT To Do

- NEVER store audio recordings — transcripts only
- NEVER hardcode API keys — use .env
- NEVER skip safety flag checks — false negatives are unacceptable
- NEVER use `any` type — use `unknown` and narrow
- NEVER put scoring logic outside `packages/shared`
- NEVER trust client-only scoring — server always re-validates
- NEVER continue screening after safety flag triggers
