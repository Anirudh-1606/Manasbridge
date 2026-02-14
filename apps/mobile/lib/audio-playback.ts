import { AudioContext, AudioBufferQueueSourceNode } from 'react-native-audio-api';
import type { AudioBuffer } from 'react-native-audio-api';
import { DEFAULT_AUDIO_CONFIG } from '@manasbridge/shared';
import { base64ToInt16Array, int16ToFloat32 } from './audio-utils';

// --- Event types ---

type AudioPlaybackEvent = 'playbackStarted' | 'playbackStopped' | 'error';

interface PlaybackEventCallbacks {
  playbackStarted: () => void;
  playbackStopped: () => void;
  error: (error: Error) => void;
}

// --- AudioPlayback ---

export class AudioPlayback {
  private audioContext: AudioContext | null = null;
  private queueSource: AudioBufferQueueSourceNode | null = null;
  private active = false;
  private readonly listeners = new Map<AudioPlaybackEvent, Set<(...args: never[]) => void>>();

  start(): void {
    if (this.active) {
      return;
    }

    try {
      this.initAudioContext();
      this.active = true;
      this.emit('playbackStarted');
    } catch (error) {
      this.emit('error', error instanceof Error ? error : new Error('Failed to start playback'));
    }
  }

  enqueueChunk(base64Pcm: string): void {
    if (!this.active || !this.audioContext || !this.queueSource) {
      return;
    }

    try {
      const int16Data = base64ToInt16Array(base64Pcm);
      const float32Data = int16ToFloat32(int16Data);
      const audioBuffer = this.createAudioBuffer(float32Data);
      this.queueSource.enqueueBuffer(audioBuffer);
    } catch (error) {
      this.emit('error', error instanceof Error ? error : new Error('Failed to enqueue audio'));
    }
  }

  stop(): void {
    if (!this.active) {
      return;
    }

    this.active = false;
    this.cleanup();
    this.emit('playbackStopped');
  }

  interrupt(): void {
    if (!this.active || !this.queueSource) {
      return;
    }

    try {
      this.queueSource.clearBuffers();
    } catch (error) {
      this.emit(
        'error',
        error instanceof Error ? error : new Error('Failed to interrupt playback'),
      );
    }
  }

  isActive(): boolean {
    return this.active;
  }

  // --- Event registration ---

  on<E extends AudioPlaybackEvent>(event: E, callback: PlaybackEventCallbacks[E]): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as (...args: never[]) => void);
  }

  off<E extends AudioPlaybackEvent>(event: E, callback: PlaybackEventCallbacks[E]): void {
    this.listeners.get(event)?.delete(callback as (...args: never[]) => void);
  }

  // --- Internal ---

  private initAudioContext(): void {
    this.audioContext = new AudioContext({
      sampleRate: DEFAULT_AUDIO_CONFIG.outputSampleRate,
    });

    this.queueSource = this.audioContext.createBufferQueueSource();
    this.queueSource.connect(this.audioContext.destination);
    this.queueSource.start();

    // Resume in case audio context is in suspended state
    this.audioContext.resume();
  }

  private createAudioBuffer(float32Data: Float32Array): AudioBuffer {
    const buffer = this.audioContext!.createBuffer(
      DEFAULT_AUDIO_CONFIG.channelCount,
      float32Data.length,
      DEFAULT_AUDIO_CONFIG.outputSampleRate,
    );

    buffer.copyToChannel(float32Data, 0);
    return buffer;
  }

  private cleanup(): void {
    try {
      this.queueSource?.stop();
    } catch {
      // Ignore stop errors
    }

    try {
      this.audioContext?.close();
    } catch {
      // Ignore close errors
    }

    this.queueSource = null;
    this.audioContext = null;
  }

  private emit<E extends AudioPlaybackEvent>(
    event: E,
    ...args: Parameters<PlaybackEventCallbacks[E]>
  ): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      for (const cb of callbacks) {
        (cb as (...a: Parameters<PlaybackEventCallbacks[E]>) => void)(...args);
      }
    }
  }
}
