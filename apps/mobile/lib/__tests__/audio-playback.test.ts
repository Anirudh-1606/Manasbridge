import { AudioPlayback } from '../audio-playback';

// --- Mocks ---

const mockEnqueueBuffer = jest.fn().mockReturnValue('buffer-id');
const mockClearBuffers = jest.fn();
const mockQueueStart = jest.fn();
const mockQueueStop = jest.fn();
const mockQueueConnect = jest.fn();
const mockContextClose = jest.fn().mockResolvedValue(true);
const mockContextResume = jest.fn().mockResolvedValue(true);
const mockCreateBuffer = jest.fn().mockImplementation((_channels: number, length: number) => ({
  length,
  copyToChannel: jest.fn(),
}));

jest.mock('react-native-audio-api', () => {
  return {
    AudioContext: jest.fn().mockImplementation((options: { sampleRate?: number }) => ({
      sampleRate: options?.sampleRate ?? 24000,
      close: mockContextClose,
      resume: mockContextResume,
      destination: {},
      createBufferQueueSource: () => ({
        enqueueBuffer: mockEnqueueBuffer,
        clearBuffers: mockClearBuffers,
        start: mockQueueStart,
        stop: mockQueueStop,
        connect: mockQueueConnect,
      }),
      createBuffer: mockCreateBuffer,
    })),
    AudioBufferQueueSourceNode: jest.fn(),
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

describe('AudioPlayback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('start/stop lifecycle', () => {
    it('should not be active initially', () => {
      const playback = new AudioPlayback();
      expect(playback.isActive()).toBe(false);
    });

    it('should become active after start()', () => {
      const playback = new AudioPlayback();
      playback.start();
      expect(playback.isActive()).toBe(true);
    });

    it('should create AudioContext with sampleRate 24000', () => {
      const { AudioContext } = require('react-native-audio-api');
      const playback = new AudioPlayback();
      playback.start();
      expect(AudioContext).toHaveBeenCalledWith({ sampleRate: 24000 });
    });

    it('should emit playbackStarted event', () => {
      const playback = new AudioPlayback();
      const fn = jest.fn();
      playback.on('playbackStarted', fn);
      playback.start();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should connect queue source to destination and start it', () => {
      const playback = new AudioPlayback();
      playback.start();
      expect(mockQueueConnect).toHaveBeenCalledTimes(1);
      expect(mockQueueStart).toHaveBeenCalledTimes(1);
    });

    it('should resume audio context', () => {
      const playback = new AudioPlayback();
      playback.start();
      expect(mockContextResume).toHaveBeenCalledTimes(1);
    });

    it('should become inactive after stop()', () => {
      const playback = new AudioPlayback();
      playback.start();
      playback.stop();
      expect(playback.isActive()).toBe(false);
    });

    it('should emit playbackStopped on stop()', () => {
      const playback = new AudioPlayback();
      const fn = jest.fn();
      playback.on('playbackStopped', fn);
      playback.start();
      playback.stop();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should cleanup resources on stop()', () => {
      const playback = new AudioPlayback();
      playback.start();
      playback.stop();
      expect(mockQueueStop).toHaveBeenCalledTimes(1);
      expect(mockContextClose).toHaveBeenCalledTimes(1);
    });

    it('should not start twice', () => {
      const playback = new AudioPlayback();
      const fn = jest.fn();
      playback.on('playbackStarted', fn);
      playback.start();
      playback.start();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should not stop if not active', () => {
      const playback = new AudioPlayback();
      playback.stop();
      expect(mockQueueStop).not.toHaveBeenCalled();
    });
  });

  describe('enqueueChunk', () => {
    it('should create buffer and enqueue it', () => {
      const playback = new AudioPlayback();
      playback.start();

      // Create valid base64 for Int16Array [100, -100]
      const int16 = new Int16Array([100, -100]);
      const base64 = Buffer.from(int16.buffer).toString('base64');

      playback.enqueueChunk(base64);

      expect(mockCreateBuffer).toHaveBeenCalledWith(1, 2, 24000);
      expect(mockEnqueueBuffer).toHaveBeenCalledTimes(1);
    });

    it('should not enqueue when not active', () => {
      const playback = new AudioPlayback();
      playback.enqueueChunk('AQID');
      expect(mockEnqueueBuffer).not.toHaveBeenCalled();
    });
  });

  describe('interrupt', () => {
    it('should clear buffers on interrupt()', () => {
      const playback = new AudioPlayback();
      playback.start();
      playback.interrupt();
      expect(mockClearBuffers).toHaveBeenCalledTimes(1);
    });

    it('should not clear buffers when not active', () => {
      const playback = new AudioPlayback();
      playback.interrupt();
      expect(mockClearBuffers).not.toHaveBeenCalled();
    });
  });

  describe('event registration', () => {
    it('should support on/off for listeners', () => {
      const playback = new AudioPlayback();
      const fn = jest.fn();
      playback.on('playbackStarted', fn);
      playback.start();
      expect(fn).toHaveBeenCalledTimes(1);

      playback.off('playbackStarted', fn);
      playback.stop();
      playback.start();
      // Still 1 because we removed the listener
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
