import { Pressable, Text } from 'react-native';
import { useCallback, useState } from 'react';
import * as Speech from 'expo-speech';
import type { Language } from '@manasbridge/shared';

interface VoiceReadAloudProps {
  text: string;
  language: Language;
  autoPlay?: boolean;
}

const LOCALE_MAP: Record<Language, string> = {
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  en: 'en-IN',
};

export function VoiceReadAloud({ text, language }: VoiceReadAloudProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handlePress = useCallback(() => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    Speech.speak(text, {
      language: LOCALE_MAP[language],
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }, [text, language, isSpeaking]);

  return (
    <Pressable
      onPress={handlePress}
      style={{ minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontSize: 24 }}>{isSpeaking ? '🔊' : '🔈'}</Text>
    </Pressable>
  );
}
