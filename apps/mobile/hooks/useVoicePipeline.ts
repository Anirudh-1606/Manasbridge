import { useState, useRef, useCallback, useEffect } from 'react';
import type { ConnectionState } from '@manasbridge/shared';
import { ConnectionState as CS } from '@manasbridge/shared';
import { GeminiLiveClient } from '../lib/gemini-live';
import { AudioCapture } from '../lib/audio-capture';
import { AudioPlayback } from '../lib/audio-playback';

interface Transcript {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
}

interface VoicePipelineState {
  connectionState: ConnectionState;
  isRecording: boolean;
  transcripts: Transcript[];
  error: Error | null;
}

interface VoicePipelineActions {
  connect: (systemPrompt: string) => void;
  disconnect: () => void;
  startRecording: () => void;
  stopRecording: () => void;
}

export function useVoicePipeline(): VoicePipelineState & VoicePipelineActions {
  const [connectionState, setConnectionState] = useState<ConnectionState>(CS.IDLE);
  const [isRecording, setIsRecording] = useState(false);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [error, setError] = useState<Error | null>(null);

  const geminiRef = useRef<GeminiLiveClient | null>(null);
  const captureRef = useRef<AudioCapture | null>(null);
  const playbackRef = useRef<AudioPlayback | null>(null);
  const transcriptIdRef = useRef(0);

  const addTranscript = useCallback((text: string, isUser: boolean) => {
    transcriptIdRef.current += 1;
    const id = `t_${transcriptIdRef.current}`;
    setTranscripts((prev) => [...prev, { id, text, isUser, timestamp: Date.now() }]);
  }, []);

  const connect = useCallback((systemPrompt: string) => {
    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      setError(new Error('GEMINI_API_KEY not configured'));
      return;
    }

    const gemini = new GeminiLiveClient({
      apiKey,
      systemInstruction: systemPrompt,
    });

    const capture = new AudioCapture();
    const playback = new AudioPlayback();

    gemini.on('connectionStateChange', (state: ConnectionState) => {
      setConnectionState(state);
    });

    gemini.on('audioChunk', (base64Audio: string) => {
      playback.enqueueChunk(base64Audio);
    });

    gemini.on('transcript', (text: string, isInput: boolean) => {
      if (text.trim()) {
        addTranscript(text, isInput);
      }
    });

    gemini.on('interrupted', () => {
      playback.interrupt();
    });

    gemini.on('error', (err: Error) => {
      setError(err);
    });

    capture.on('audioChunk', (base64Pcm: string) => {
      gemini.sendAudio(base64Pcm);
    });

    capture.on('error', (err: Error) => {
      setError(err);
    });

    geminiRef.current = gemini;
    captureRef.current = capture;
    playbackRef.current = playback;

    setTranscripts([]);
    setError(null);
    gemini.connect();
    playback.start();
  }, [addTranscript]);

  const disconnect = useCallback(() => {
    captureRef.current?.stop();
    playbackRef.current?.stop();
    geminiRef.current?.disconnect();
    setIsRecording(false);
    geminiRef.current = null;
    captureRef.current = null;
    playbackRef.current = null;
  }, []);

  const startRecording = useCallback(() => {
    captureRef.current?.start();
    setIsRecording(true);
  }, []);

  const stopRecording = useCallback(() => {
    captureRef.current?.stop();
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      captureRef.current?.stop();
      playbackRef.current?.stop();
      geminiRef.current?.disconnect();
    };
  }, []);

  return {
    connectionState,
    isRecording,
    transcripts,
    error,
    connect,
    disconnect,
    startRecording,
    stopRecording,
  };
}
