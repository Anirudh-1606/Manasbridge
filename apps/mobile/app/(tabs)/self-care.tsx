import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HELPLINES } from '@manasbridge/shared';
import { useTranslation } from '../../hooks/useTranslation';
import { useLanguage } from '../../hooks/useLanguage';
import { VoiceReadAloud } from '../../components/VoiceReadAloud';

export default function SelfCareScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const breathingDesc = t('self_care.breathing_desc');

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1 px-4 pt-6" contentContainerStyle={{ paddingBottom: 32 }}>
        <Text className="text-2xl font-bold text-text-primary mb-6 px-2">
          {t('self_care.title')}
        </Text>

        <View className="bg-card rounded-xl p-5 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-text-primary">
              {t('self_care.breathing_title')}
            </Text>
            <VoiceReadAloud text={breathingDesc} language={language} />
          </View>
          <Text className="text-body-min text-text-secondary leading-6">
            {breathingDesc}
          </Text>
        </View>

        <Text className="text-lg font-semibold text-text-primary mb-3 px-2">
          {t('self_care.helplines_title')}
        </Text>

        {HELPLINES.map((helpline) => (
          <Pressable
            key={helpline.phone}
            onPress={() => Linking.openURL(`tel:${helpline.phone}`)}
            className="bg-card rounded-xl p-4 mb-3 flex-row items-center justify-between"
            style={{ minHeight: 48 }}
          >
            <View className="flex-1 mr-3">
              <Text className="text-body-min font-semibold text-text-primary">
                {helpline.name}
              </Text>
              <Text className="text-sm text-text-secondary mt-1">
                {helpline.description[language]}
              </Text>
              <Text className="text-sm text-text-muted mt-1">
                {helpline.available}
              </Text>
            </View>
            <View className="bg-accent/20 rounded-lg px-3 py-2">
              <Text className="text-accent font-bold">{helpline.phone}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
