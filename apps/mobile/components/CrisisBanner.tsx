import { View, Text, Pressable, Linking } from 'react-native';
import type { Language } from '@manasbridge/shared';
import { HELPLINES } from '@manasbridge/shared';
import { useTranslation } from '../hooks/useTranslation';

interface CrisisBannerProps {
  language: Language;
}

export function CrisisBanner({ language }: CrisisBannerProps) {
  const { t } = useTranslation();

  return (
    <View className="rounded-xl mx-4 p-4" style={{ backgroundColor: '#E63946' }}>
      <Text className="text-lg font-bold text-white mb-1">
        {t('crisis.title')}
      </Text>
      <Text className="text-body-min text-white mb-3 opacity-90">
        {t('crisis.message')}
      </Text>
      {HELPLINES.map((helpline) => (
        <Pressable
          key={helpline.phone}
          onPress={() => Linking.openURL(`tel:${helpline.phone}`)}
          className="flex-row items-center justify-between bg-white/20 rounded-lg p-3 mb-2"
          style={{ minHeight: 48 }}
        >
          <View className="flex-1">
            <Text className="text-white font-semibold">{helpline.name}</Text>
            <Text className="text-white/80 text-sm">
              {helpline.description[language]}
            </Text>
          </View>
          <View className="ml-3 bg-white rounded-lg px-3 py-2">
            <Text className="font-bold" style={{ color: '#E63946' }}>
              {helpline.phone}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
