import { AudioCapture } from '../audio-capture';

// --- Mocks ---

const mockStart = jest.fn();
const mockStop = jest.fn();
const mockOnAudioReady = jest.fn();
const mockRecorderDisconnect = jest.fn();
const mockContextClose = jest.fn().mockResolvedValue(true);
const mockContextResume = jest.fn().mockResolvedValue(true);

let capturedOnAudioReady: ((event: unknown) => void) | null = null;

jest.mock('react-native-audio-api', () => {
  return {
    AudioContext: jest.fn().mockImplementation(() => ({
      sampleRate: 16000,
      close: mockContextClose,
      resume: mockContextResume,
      destination: {},
    })),
    AudioRecorder: jest.fn().mockImplementation(() => ({
      start: mockStart,
      stop: mockStop,
      onAudioReady: (cb: (event: unknown) => void) => {
        capturedOnAudioReady = cb;
        mockOnAudioReady(cb);
      },
      disconnect: mockRecorderDisconnect,
    })),
    AudioBuffer: jest.fn(),
  };
});

jest.mock('react-native-quick-base64', () => ({
  fromByteArray: (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64'),
  toByteArray: (base64: string): Uint8Array => {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  },
}));

describe('AudioCapture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedOnAudioReady = null;
  });

  describe('start/stop lifecycle', () => {
    it('should not be active initially', () => {
      const capture = new AudioCapture();
      expect(capture.isActive()).toBe(false);
    });

    it('should become active after start()', () => {
      const capture = new AudioCapture();
      capture.start();
      expect(capture.isActive()).toBe(true);
    });

    it('should call recorder.start()', () => {
      const capture = new AudioCapture();
      capture.start();
      expect(mockStart).toHaveBeenCalledTimes(1);
    });

    it('should register onAudioReady callback', () => {
      const capture = new AudioCapture();
      capture.start();
      expect(mockOnAudioReady).toHaveBeenCalledTimes(1);
    });

    it('should become inactive after stop()', () => {
      const capture = new AudioCapture();
      capture.start();
      capture.stop();
      expect(capture.isActive()).toBe(false);
    });

    it('should call recorder.stop() and context.close()', () => {
      const capture = new AudioCapture();
      capture.start();
      capture.stop();
      expect(mockStop).toHaveBeenCalledTimes(1);
      expect(mockContextClose).toHaveBeenCalledTimes(1);
    });

    it('should not start twice', () => {
      const capture = new AudioCapture();
      capture.start();
      capture.start();
      expect(mockStart).toHaveBeenCalledTimes(1);
    });

    it('should not stop if not active', () => {
      const capture = new AudioCapture();
      capture.stop();
      expect(mockStop).not.toHaveBeenCalled();
    });
  });

  describe('audio processing', () => {
    it('should emit base64 audio chunks via onAudioReady', () => {
      const capture = new AudioCapture();
      const audioFn = jest.fn();
      capture.on('audioChunk', audioFn);

      capture.start();

      // Simulate audio ready event with AudioBuffer-like object
      const float32Data = new Float32Array([0.5, -0.5, 0.0]);
      capturedOnAudioReady!({
        buffer: { getChannelData: () => float32Data },
        numFrames: 3,
        when: 0,
      });

      expect(audioFn).toHaveBeenCalledTimes(1);
      // Should be a base64 string
      expect(typeof audioFn.mock.calls[0][0]).toBe('string');
    });

    it('should emit error on processing failure', () => {
      const capture = new AudioCapture();
      const errorFn = jest.fn();
      capture.on('error', errorFn);

      capture.start();

      // Pass invalid data to trigger error
      capturedOnAudioReady!({
        buffer: {
          getChannelData: () => {
            throw new Error('bad buffer');
          },
        },
        numFrames: 0,
        when: 0,
      });

      expect(errorFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('event registration', () => {
    it('should support on/off for listeners', () => {
      const capture = new AudioCapture();
      const fn = jest.fn();

      capture.on('audioChunk', fn);
      capture.start();

      const float32Data = new Float32Array([0.0]);
      capturedOnAudioReady!({
        buffer: { getChannelData: () => float32Data },
        numFrames: 1,
        when: 0,
      });

      expect(fn).toHaveBeenCalledTimes(1);

      capture.off('audioChunk', fn);

      capturedOnAudioReady!({
        buffer: { getChannelData: () => float32Data },
        numFrames: 1,
        when: 0,
      });

      // Should still be 1 since we removed the listener
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
