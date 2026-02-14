import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import type { Language } from '@manasbridge/shared';
import { useLanguage } from '../../hooks/useLanguage';

const LANGUAGES: Array<{ code: Language; native: string; greeting: string }> = [
  { code: 'te', native: 'తెలుగు', greeting: 'నమస్కారం! మీ భాషను ఎంచుకోండి' },
  { code: 'hi', native: 'हिन्दी', greeting: 'नमस्ते! अपनी भाषा चुनें' },
  { code: 'ta', native: 'தமிழ்', greeting: 'வணக்கம்! உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்' },
  { code: 'en', native: 'English', greeting: 'Hello! Choose your language' },
];

const LOCALE_MAP: Record<Language, string> = {
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  en: 'en-IN',
};

export default function LanguageSelectScreen() {
  const { setLanguage } = useLanguage();

  const handleSelect = (lang: Language, greeting: string) => {
    Speech.speak(greeting, { language: LOCALE_MAP[lang] });
    setLanguage(lang);
    router.push('/(auth)/phone-verify');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-center px-6">
        <Text className="text-3xl font-bold text-text-primary text-center mb-2">
          ManasBridge
        </Text>
        <Text className="text-body-min text-text-secondary text-center mb-10">
          Choose your language
        </Text>

        <View className="gap-4">
          {LANGUAGES.map(({ code, native, greeting }) => (
            <Pressable
              key={code}
              onPress={() => handleSelect(code, greeting)}
              className="bg-card rounded-2xl items-center justify-center border border-border"
              style={{ minHeight: 72 }}
            >
              <Text className="text-2xl font-bold text-text-primary">{native}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
