import {
  downsampleTo16kHz,
  float32ToInt16,
  int16ToFloat32,
  int16ArrayToBase64,
  base64ToInt16Array,
  calculateChunkSize,
} from '../audio-utils';

// Mock react-native-quick-base64
jest.mock('react-native-quick-base64', () => ({
  fromByteArray: (bytes: Uint8Array): string => {
    return Buffer.from(bytes).toString('base64');
  },
  toByteArray: (base64: string): Uint8Array => {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  },
}));

describe('downsampleTo16kHz', () => {
  it('should produce correct output length for 44.1kHz input', () => {
    const input = new Float32Array(44100); // 1 second at 44.1kHz
    const output = downsampleTo16kHz(input, 44100);
    expect(output.length).toBe(Math.floor(44100 / (44100 / 16000)));
  });

  it('should produce correct output length for 48kHz input', () => {
    const input = new Float32Array(48000); // 1 second at 48kHz
    const output = downsampleTo16kHz(input, 48000);
    expect(output.length).toBe(Math.floor(48000 / (48000 / 16000)));
  });

  it('should return identity (same length) for 16kHz input', () => {
    const input = new Float32Array(1600);
    const output = downsampleTo16kHz(input, 16000);
    expect(output.length).toBe(1600);
  });

  it('should convert boundary value -1.0 to -32768', () => {
    const input = new Float32Array([-1.0]);
    const output = downsampleTo16kHz(input, 16000);
    expect(output[0]).toBe(-32768);
  });

  it('should convert boundary value 0.0 to 0', () => {
    const input = new Float32Array([0.0]);
    const output = downsampleTo16kHz(input, 16000);
    expect(output[0]).toBe(0);
  });

  it('should convert boundary value 1.0 to 32767', () => {
    const input = new Float32Array([1.0]);
    const output = downsampleTo16kHz(input, 16000);
    expect(output[0]).toBe(32767);
  });

  it('should clamp values greater than 1.0', () => {
    const input = new Float32Array([1.5]);
    const output = downsampleTo16kHz(input, 16000);
    expect(output[0]).toBe(32767);
  });

  it('should clamp values less than -1.0', () => {
    const input = new Float32Array([-1.5]);
    const output = downsampleTo16kHz(input, 16000);
    expect(output[0]).toBe(-32768);
  });

  it('should handle empty buffer', () => {
    const input = new Float32Array(0);
    const output = downsampleTo16kHz(input, 44100);
    expect(output.length).toBe(0);
  });
});

describe('float32ToInt16', () => {
  it('should convert Float32 samples to Int16', () => {
    const input = new Float32Array([0.0, 0.5, -0.5, 1.0, -1.0]);
    const output = float32ToInt16(input);

    expect(output[0]).toBe(0);
    expect(output[1]).toBe(Math.floor(0.5 * 32767));
    expect(output[2]).toBe(Math.floor(-0.5 * 32768));
    expect(output[3]).toBe(32767);
    expect(output[4]).toBe(-32768);
  });

  it('should preserve length', () => {
    const input = new Float32Array(100);
    const output = float32ToInt16(input);
    expect(output.length).toBe(100);
  });
});

describe('int16ToFloat32', () => {
  it('should convert Int16 samples to Float32', () => {
    const input = new Int16Array([0, 32767, -32768]);
    const output = int16ToFloat32(input);

    expect(output[0]).toBeCloseTo(0.0, 4);
    expect(output[1]).toBeCloseTo(32767 / 32768, 4);
    expect(output[2]).toBeCloseTo(-1.0, 4);
  });

  it('should preserve length', () => {
    const input = new Int16Array(50);
    const output = int16ToFloat32(input);
    expect(output.length).toBe(50);
  });
});

describe('float32ToInt16 / int16ToFloat32 round-trip', () => {
  it('should round-trip within tolerance', () => {
    const original = new Float32Array([0.0, 0.25, -0.25, 0.75, -0.75]);
    const int16 = float32ToInt16(original);
    const recovered = int16ToFloat32(int16);

    for (let i = 0; i < original.length; i++) {
      // Tolerance of ~1/32768 ≈ 0.00003 due to quantization
      expect(recovered[i]).toBeCloseTo(original[i]!, 3);
    }
  });
});

describe('int16ArrayToBase64 / base64ToInt16Array', () => {
  it('should round-trip correctly', () => {
    const original = new Int16Array([100, 200, -100, -200, 0, 32767, -32768]);
    const base64 = int16ArrayToBase64(original);
    const recovered = base64ToInt16Array(base64);

    expect(recovered.length).toBe(original.length);
    for (let i = 0; i < original.length; i++) {
      expect(recovered[i]).toBe(original[i]);
    }
  });

  it('should handle known values', () => {
    const input = new Int16Array([1]);
    const base64 = int16ArrayToBase64(input);
    const recovered = base64ToInt16Array(base64);
    expect(recovered[0]).toBe(1);
  });

  it('should handle empty arrays', () => {
    const input = new Int16Array(0);
    const base64 = int16ArrayToBase64(input);
    const recovered = base64ToInt16Array(base64);
    expect(recovered.length).toBe(0);
  });

  it('should handle negative values', () => {
    const input = new Int16Array([-1, -32768, -100]);
    const base64 = int16ArrayToBase64(input);
    const recovered = base64ToInt16Array(base64);

    expect(recovered[0]).toBe(-1);
    expect(recovered[1]).toBe(-32768);
    expect(recovered[2]).toBe(-100);
  });
});

describe('calculateChunkSize', () => {
  it('should calculate 1600 samples for 16kHz at 100ms', () => {
    expect(calculateChunkSize(16000, 100)).toBe(1600);
  });

  it('should calculate 2400 samples for 24kHz at 100ms', () => {
    expect(calculateChunkSize(24000, 100)).toBe(2400);
  });

  it('should calculate 800 samples for 16kHz at 50ms', () => {
    expect(calculateChunkSize(16000, 50)).toBe(800);
  });

  it('should return 0 for 0ms duration', () => {
    expect(calculateChunkSize(16000, 0)).toBe(0);
  });
});
