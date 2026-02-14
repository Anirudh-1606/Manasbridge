# EPIC 3: Gemini Live API Voice Pipeline

## Context

EPIC 3 builds the bidirectional audio pipeline between the React Native mobile app and Google's Gemini Live API. This is the core technical foundation — EPIC 4 (clinical screening engine) and EPIC 6 (mobile UI) both depend on it. The app is pre-implementation: only scaffolding exists (shared types/scoring in `packages/shared`, minimal mobile/backend scaffolds).

**Goal**: User taps mic → speaks in Telugu/Hindi/Tamil/English → audio streams to Gemini via WebSocket → Gemini responds with voice → played on speaker. Latency < 2 seconds.

---

## Key Design Decisions

1. **Audio library**: `react-native-audio-api` — provides `AudioRecorder.onAudioReady()` for raw Float32 PCM capture and `AudioBufferQueueSourceNode` for seamless queued playback. Requires dev build (no Expo Go).

2. **Gemini API correction**: Use `responseModalities: ["AUDIO"]` (not `["AUDIO", "TEXT"]` — only one modality supported per session). Enable `inputAudioTranscription` + `outputAudioTranscription` in setup to get transcripts alongside audio.

3. **Base64**: Add `react-native-quick-base64` for fast native-speed encoding/decoding (btoa/atob unreliable in React Native).

4. **Downsampling**: Request 16kHz from `AudioRecorder` directly. Keep software downsampler as fallback if hardware can't provide 16kHz.

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `apps/mobile/package.json` | Modify | Add `react-native-audio-api`, `react-native-quick-base64` |
| `apps/mobile/app.json` | Modify | Add `react-native-audio-api` Expo plugin |
| `packages/shared/src/types/voice-pipeline.ts` | **Create** | ConnectionState, Gemini message types, AudioConfig |
| `packages/shared/src/types/index.ts` | Modify | Re-export voice-pipeline types |
| `packages/shared/src/constants/audio.ts` | **Create** | DEFAULT_AUDIO_CONFIG constant |
| `packages/shared/src/constants/index.ts` | Modify | Re-export audio constants |
| `packages/shared/src/index.ts` | Modify | Re-export new types + constants |
| `apps/mobile/lib/audio-utils.ts` | **Create** | Pure audio conversion functions |
| `apps/mobile/lib/gemini-live.ts` | **Create** | WebSocket client for Gemini Live API |
| `apps/mobile/lib/audio-capture.ts` | **Create** | Mic recording → 16kHz PCM streaming |
| `apps/mobile/lib/audio-playback.ts` | **Create** | 24kHz PCM → speaker playback |
| `apps/mobile/lib/index.ts` | **Create** | Barrel export |
| `apps/mobile/lib/__tests__/audio-utils.test.ts` | **Create** | Tests for format conversion |
| `apps/mobile/lib/__tests__/gemini-live.test.ts` | **Create** | Tests for WebSocket client |
| `apps/mobile/lib/__tests__/audio-capture.test.ts` | **Create** | Tests for mic capture |
| `apps/mobile/lib/__tests__/audio-playback.test.ts` | **Create** | Tests for playback |

---

## Implementation Steps

### Phase 0: Dependencies

**Step 0.1** — Add deps to `apps/mobile/package.json`:
- `react-native-audio-api: ^0.7.0`
- `react-native-quick-base64: ^2.1.0`

**Step 0.2** — Add plugin to `apps/mobile/app.json`:
```json
"plugins": ["expo-router", "react-native-audio-api"]
```

**Step 0.3** — Run `npm install` from monorepo root.

### Phase 1: Shared Types (`packages/shared`)

**Step 1.1** — Create `packages/shared/src/types/voice-pipeline.ts`:

- `ConnectionState` as const object + type (`IDLE | CONNECTING | ACTIVE | RECONNECTING | ERROR | CLOSED`)
- `AudioConfig` interface (inputSampleRate, outputSampleRate, channelCount, bitDepth, chunkDurationMs, inputMimeType, outputMimeType)
- Gemini client→server messages:
  - `GeminiSetupMessage` — setup with model, generationConfig (responseModalities: ["AUDIO"], speechConfig, inputAudioTranscription, outputAudioTranscription), systemInstruction
  - `GeminiAudioInputMessage` — realtimeInput.mediaChunks with mimeType + base64 data
  - `GeminiClientContentMessage` — clientContent.turns for text input
  - `GeminiClientMessage` union type
- Gemini server→client messages:
  - `GeminiAudioPart` / `GeminiTextPart` / `GeminiPart` union
  - `GeminiServerContentMessage` — serverContent with modelTurn, turnComplete, interrupted, inputTranscription, outputTranscription
  - `GeminiSetupCompleteMessage`
  - `GeminiGoAwayMessage` (session expiring warning)
  - `GeminiServerMessage` union type
- `GeminiLiveCallbacks` interface (onAudioChunk, onTranscript, onTurnComplete, onError, onConnectionStateChange, onInterrupted, onSetupComplete)
- Type guards: `isGeminiAudioPart()`, `isGeminiTextPart()`

**Step 1.2** — Create `packages/shared/src/constants/audio.ts`:
- Export `DEFAULT_AUDIO_CONFIG` with concrete values (16kHz in, 24kHz out, mono, 16-bit, 100ms chunks)

**Step 1.3** — Update barrel exports in `types/index.ts`, `constants/index.ts`, and root `index.ts`.

### Phase 2: Audio Utilities (`apps/mobile/lib/audio-utils.ts`)

**Step 2.1** — Create `apps/mobile/lib/audio-utils.ts` with pure functions:

- `downsampleTo16kHz(buffer: Float32Array, inputSampleRate: number): Int16Array` — nearest-neighbor downsample, clamp [-1,1] → Int16 range
- `float32ToInt16(buffer: Float32Array): Int16Array` — convert without resampling (when hardware already provides 16kHz)
- `int16ToFloat32(data: Int16Array): Float32Array` — for playback (Int16 → Float32 [-1,1])
- `int16ArrayToBase64(data: Int16Array): string` — using react-native-quick-base64
- `base64ToInt16Array(base64: string): Int16Array` — decode for received audio
- `calculateChunkSize(sampleRate: number, durationMs: number): number` — e.g. 16000 Hz × 100ms = 1600 samples

### Phase 3: GeminiLiveClient (`apps/mobile/lib/gemini-live.ts`)

**Step 3.1** — Create WebSocket client class:

```
class GeminiLiveClient {
  // Config
  constructor(config: { apiKey, model?, voiceName?, systemInstruction?, enableTranscription? })

  // Public API
  connect(): void
  disconnect(): void
  sendAudio(base64PcmChunk: string): void
  sendText(text: string): void
  getConnectionState(): ConnectionState

  // Event registration
  on(event, callback): void
  off(event): void

  // Internal
  private ws: WebSocket | null
  private connectionState: ConnectionState
  private reconnectAttempts: number  // max 4
  private buildWebSocketUrl(): string
  private sendSetupMessage(): void
  private handleMessage(event: MessageEvent): void
  private handleServerContent(content): void
  private attemptReconnect(): void  // exponential backoff: 1s, 2s, 4s, 8s
  private setConnectionState(state): void
  private cleanup(): void
}
```

Key protocol details:
- URL: `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`
- First message on open = setup message, wait for `setupComplete` before sending audio
- `sendAudio()` wraps base64 in `{ realtimeInput: { mediaChunks: [{ mimeType: "audio/pcm;rate=16000", data }] } }`
- Parse incoming: extract audio inlineData → `onAudioChunk`, text parts → `onTranscript`, inputTranscription/outputTranscription → `onTranscript(text, isInput)`, turnComplete → `onTurnComplete`, interrupted → `onInterrupted`, goAway → proactive reconnect
- Auto-reconnect on unexpected close (not on explicit `disconnect()`)
- API key from `process.env.EXPO_PUBLIC_GEMINI_API_KEY`

### Phase 4: AudioCapture (`apps/mobile/lib/audio-capture.ts`)

**Step 4.1** — Create mic capture class using `react-native-audio-api`:

```
class AudioCapture {
  // Public API
  async requestPermission(): Promise<boolean>
  async start(): Promise<void>
  stop(): void
  isActive(): boolean

  // Events
  on(event, callback): void  // onAudioChunk(base64Pcm), onError, onPermissionDenied
  off(event): void

  // Internal
  private recorder: AudioRecorder | null
  private audioContext: AudioContext | null
  private handleAudioReady(data: { buffer: Float32Array, numFrames: number }): void
  private cleanup(): void
}
```

Key details:
- `AudioRecorder` configured with `sampleRate: 16000`, `bufferLength: 1600` (100ms), `channelCount: 1`
- `onAudioReady` callback: if hardware provides 16kHz, use `float32ToInt16` directly; otherwise `downsampleTo16kHz`
- Convert Int16 → base64 via `int16ArrayToBase64`, emit via `onAudioChunk`
- `start()` creates fresh AudioContext + AudioRecorder each time
- `stop()` immediately releases resources

### Phase 5: AudioPlayback (`apps/mobile/lib/audio-playback.ts`)

**Step 5.1** — Create playback class using `react-native-audio-api`:

```
class AudioPlayback {
  // Public API
  start(): void
  enqueueChunk(base64Pcm: string): void
  stop(): void
  interrupt(): void  // barge-in: clear queued buffers
  isActive(): boolean

  // Events
  on(event, callback): void  // onPlaybackStarted, onPlaybackStopped, onError
  off(event): void

  // Internal
  private audioContext: AudioContext | null  // sampleRate: 24000
  private queueSource: AudioBufferQueueSourceNode | null
  private initAudioContext(): void
  private createAudioBuffer(float32Data: Float32Array): AudioBuffer
  private cleanup(): void
}
```

Key details:
- `AudioContext` with `sampleRate: 24000` to match Gemini output
- `AudioBufferQueueSourceNode` for seamless sequential playback (no gaps/pops)
- `enqueueChunk`: base64 → `base64ToInt16Array` → `int16ToFloat32` → create `AudioBuffer` → `queueSource.enqueueBuffer()`
- `interrupt()` calls `queueSource.clearBuffers()` — used for barge-in
- `start()` calls `audioContext.resume()` for suspension handling

### Phase 6: Barrel Export

**Step 6.1** — Create `apps/mobile/lib/index.ts` re-exporting all public APIs.

### Phase 7: Tests

**Step 7.1** — `apps/mobile/lib/__tests__/audio-utils.test.ts` (highest priority):
- `downsampleTo16kHz`: 44.1kHz input → correct output length; 48kHz → correct; 16kHz → identity; boundary values (-1.0 → -32768, 0.0 → 0, 1.0 → 32767); clamps >1.0 and <-1.0; empty buffer
- `float32ToInt16` / `int16ToFloat32`: round-trip within tolerance
- `int16ArrayToBase64` / `base64ToInt16Array`: round-trip; known values; empty arrays; negative values
- `calculateChunkSize`: 16kHz×100ms=1600; 24kHz×100ms=2400

**Step 7.2** — `apps/mobile/lib/__tests__/gemini-live.test.ts` (mock WebSocket):
- Connection lifecycle: IDLE → CONNECTING → ACTIVE → CLOSED
- Setup message format correctness (responseModalities: ["AUDIO"], transcription flags)
- Message parsing: audio parts, text parts, turnComplete, interrupted, transcription
- Reconnect: exponential backoff timing, max attempts, ERROR state after exhaustion
- No reconnect after explicit disconnect()
- goAway message triggers proactive reconnect
- Sending before ACTIVE state logs error

**Step 7.3** — `apps/mobile/lib/__tests__/audio-capture.test.ts` (mock react-native-audio-api):
- Permission request flow
- Start/stop lifecycle
- onAudioReady processes buffers → emits base64 chunks
- Cleanup on stop

**Step 7.4** — `apps/mobile/lib/__tests__/audio-playback.test.ts` (mock react-native-audio-api):
- AudioContext created with sampleRate 24000
- enqueueChunk creates buffer and enqueues
- interrupt() clears buffers
- stop() cleans up

---

## Execution Order (Critical Path)

```
Phase 0: deps + config
    ↓
Phase 1: shared types (voice-pipeline.ts, audio.ts, barrel exports)
    ↓
Phase 2: audio-utils.ts (pure functions, no native deps)
    ↓
Phase 3: gemini-live.ts ←──┐
    ↓                       │ (parallel — no deps on each other)
Phase 4: audio-capture.ts ─┘
    ↓
Phase 5: audio-playback.ts
    ↓
Phase 6: barrel export
    ↓
Phase 7: all tests (parallel)
```

---

## Out of Scope

- System prompts for clinical screening (EPIC 4)
- Screening state machine / result parsing (EPIC 4)
- React hooks (`useVoicePipeline`) or UI components (EPIC 6)
- Text-only fallback mode (EPIC 12)
- Backend changes (none needed for EPIC 3)

---

## Verification

1. **Typecheck**: `cd apps/mobile && npx tsc --noEmit` — must pass with zero errors
2. **Tests**: `cd apps/mobile && npm test -- --testPathPattern=audio-utils` (repeat for each test file)
3. **Shared typecheck**: `cd packages/shared && npm run typecheck`
4. **Lint**: `npm run lint` from monorepo root
