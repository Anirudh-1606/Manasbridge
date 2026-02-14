import { View, Text, Pressable, Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { VoiceMicButton } from '../../components/VoiceMicButton';
import { VoiceReadAloud } from '../../components/VoiceReadAloud';
import { SeverityBadge } from '../../components/SeverityBadge';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { useScreeningHistory } from '../../hooks/useApi';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { data: screenings } = useScreeningHistory();

  const lastScreening = screenings?.[0];

  const greeting = t('home.greeting');
  const userName = user?.name?.split(' ')[0];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-6 pt-6">
          <View className="flex-row items-center gap-2 mb-8">
            <View className="flex-1">
              {userName && (
                <Text className="text-body-min text-text-secondary mb-1">
                  {userName}
                </Text>
              )}
              <Text className="text-2xl font-bold text-text-primary">
                {greeting}
              </Text>
            </View>
            <VoiceReadAloud text={greeting} language={language} />
          </View>

          <View className="items-center py-8">
            <VoiceMicButton
              state="idle"
              onPress={() => router.push('/screening/active')}
              size={120}
              label={t('home.tap_to_talk')}
            />
          </View>

          {lastScreening ? (
            <Pressable
              onPress={() => router.push('/(tabs)/history')}
              className="bg-card rounded-xl p-4 mb-4"
              style={{ minHeight: 48 }}
            >
              <Text className="text-sm text-text-secondary mb-2">
                {t('home.last_screening')}
              </Text>
              <View className="flex-row items-center justify-between">
                <Text className="text-body-min text-text-primary">
                  {lastScreening.screening_type === 'PHQ9' ? 'PHQ-9' : 'GAD-7'}
                </Text>
                <SeverityBadge
                  severity={lastScreening.severity}
                  language={language}
                  size="sm"
                />
              </View>
              <Text className="text-sm text-text-muted mt-1">
                {new Date(lastScreening.created_at).toLocaleDateString()}
              </Text>
            </Pressable>
          ) : (
            <View className="bg-card rounded-xl p-6 items-center mb-4">
              <Text className="text-body-min text-text-secondary text-center">
                {t('home.take_first_check')}
              </Text>
            </View>
          )}

          <Pressable
            onPress={() => Linking.openURL('tel:14416')}
            className="bg-card rounded-xl p-4 flex-row items-center justify-between"
            style={{ minHeight: 48 }}
          >
            <Text className="text-body-min text-text-primary">
              {t('home.talk_to_someone')}
            </Text>
            <Text className="text-accent font-semibold">14416</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
