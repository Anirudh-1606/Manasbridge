import { AudioContext, AudioRecorder, AudioBuffer } from 'react-native-audio-api';
import { DEFAULT_AUDIO_CONFIG } from '@manasbridge/shared';
import { downsampleTo16kHz, float32ToInt16, int16ArrayToBase64 } from './audio-utils';

interface AudioReadyEvent {
  buffer: AudioBuffer;
  numFrames: number;
  when: number;
}

// --- Event types ---

type AudioCaptureEvent = 'audioChunk' | 'error' | 'permissionDenied';

interface CaptureEventCallbacks {
  audioChunk: (base64Pcm: string) => void;
  error: (error: Error) => void;
  permissionDenied: () => void;
}

// --- AudioCapture ---

export class AudioCapture {
  private recorder: AudioRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private active = false;
  private readonly listeners = new Map<AudioCaptureEvent, Set<(...args: never[]) => void>>();

  start(): void {
    if (this.active) {
      return;
    }

    try {
      this.audioContext = new AudioContext({
        sampleRate: DEFAULT_AUDIO_CONFIG.inputSampleRate,
      });

      this.recorder = new AudioRecorder({
        sampleRate: DEFAULT_AUDIO_CONFIG.inputSampleRate,
        bufferLengthInSamples: 1600, // 100ms at 16kHz
      });

      this.recorder.onAudioReady((event: AudioReadyEvent) => {
        this.handleAudioReady(event);
      });

      this.recorder.start();
      this.active = true;
    } catch (error) {
      this.emit('error', error instanceof Error ? error : new Error('Failed to start capture'));
      this.cleanup();
    }
  }

  stop(): void {
    if (!this.active) {
      return;
    }

    this.active = false;

    try {
      this.recorder?.stop();
    } catch {
      // Ignore stop errors during cleanup
    }

    this.cleanup();
  }

  isActive(): boolean {
    return this.active;
  }

  // --- Event registration ---

  on<E extends AudioCaptureEvent>(event: E, callback: CaptureEventCallbacks[E]): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as (...args: never[]) => void);
  }

  off<E extends AudioCaptureEvent>(event: E, callback: CaptureEventCallbacks[E]): void {
    this.listeners.get(event)?.delete(callback as (...args: never[]) => void);
  }

  // --- Internal ---

  private handleAudioReady(event: AudioReadyEvent): void {
    try {
      const actualSampleRate = this.audioContext?.sampleRate ?? DEFAULT_AUDIO_CONFIG.inputSampleRate;

      // Get Float32 data from the AudioBuffer
      const float32Data = event.buffer.getChannelData(0);
      let int16Data: Int16Array;

      if (actualSampleRate === DEFAULT_AUDIO_CONFIG.inputSampleRate) {
        int16Data = float32ToInt16(float32Data);
      } else {
        int16Data = downsampleTo16kHz(float32Data, actualSampleRate);
      }

      const base64 = int16ArrayToBase64(int16Data);
      this.emit('audioChunk', base64);
    } catch (error) {
      this.emit(
        'error',
        error instanceof Error ? error : new Error('Audio processing failed'),
      );
    }
  }

  private cleanup(): void {
    try {
      this.audioContext?.close();
    } catch {
      // Ignore cleanup errors
    }

    this.recorder = null;
    this.audioContext = null;
  }

  private emit<E extends AudioCaptureEvent>(
    event: E,
    ...args: Parameters<CaptureEventCallbacks[E]>
  ): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      for (const cb of callbacks) {
        (cb as (...a: Parameters<CaptureEventCallbacks[E]>) => void)(...args);
      }
    }
  }
}
