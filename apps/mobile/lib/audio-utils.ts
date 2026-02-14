import { toByteArray, fromByteArray } from 'react-native-quick-base64';

/**
 * Downsample Float32 audio from inputSampleRate to 16kHz and convert to Int16.
 * Uses nearest-neighbor resampling.
 */
export function downsampleTo16kHz(buffer: Float32Array, inputSampleRate: number): Int16Array {
  if (inputSampleRate === 16000) {
    return float32ToInt16(buffer);
  }

  const ratio = inputSampleRate / 16000;
  const outputLength = Math.floor(buffer.length / ratio);
  const output = new Int16Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = Math.floor(i * ratio);
    const sample = Math.max(-1, Math.min(1, buffer[srcIndex]!));
    output[i] = sample < 0 ? Math.floor(sample * 32768) : Math.floor(sample * 32767);
  }

  return output;
}

/**
 * Convert Float32 [-1, 1] to Int16 [-32768, 32767] without resampling.
 */
export function float32ToInt16(buffer: Float32Array): Int16Array {
  const output = new Int16Array(buffer.length);

  for (let i = 0; i < buffer.length; i++) {
    const sample = Math.max(-1, Math.min(1, buffer[i]!));
    output[i] = sample < 0 ? Math.floor(sample * 32768) : Math.floor(sample * 32767);
  }

  return output;
}

/**
 * Convert Int16 [-32768, 32767] to Float32 [-1, 1] for playback.
 */
export function int16ToFloat32(data: Int16Array): Float32Array {
  const output = new Float32Array(data.length);

  for (let i = 0; i < data.length; i++) {
    output[i] = data[i]! / 32768;
  }

  return output;
}

/**
 * Encode Int16Array to base64 string using native-speed encoder.
 */
export function int16ArrayToBase64(data: Int16Array): string {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return fromByteArray(bytes);
}

/**
 * Decode base64 string to Int16Array.
 */
export function base64ToInt16Array(base64: string): Int16Array {
  const bytes = toByteArray(base64);
  return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
}

/**
 * Calculate the number of samples for a given duration at a sample rate.
 * e.g., 16000 Hz * 100ms = 1600 samples
 */
export function calculateChunkSize(sampleRate: number, durationMs: number): number {
  return Math.floor(sampleRate * (durationMs / 1000));
}
