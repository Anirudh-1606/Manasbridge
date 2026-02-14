import type { AudioConfig } from '../types/voice-pipeline';

export const DEFAULT_AUDIO_CONFIG: AudioConfig = {
  inputSampleRate: 16000,
  outputSampleRate: 24000,
  channelCount: 1,
  bitDepth: 16,
  chunkDurationMs: 100,
  inputMimeType: 'audio/pcm;rate=16000',
  outputMimeType: 'audio/pcm;rate=24000',
};
