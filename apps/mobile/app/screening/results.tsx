import { View, Text, Pressable, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { SEVERITY_CONFIG } from '@manasbridge/shared';
import { SeverityBadge } from '../../components/SeverityBadge';
import { CrisisBanner } from '../../components/CrisisBanner';
import { VoiceReadAloud } from '../../components/VoiceReadAloud';
import { useScreening } from '../../hooks/useScreening';
import { useTranslation } from '../../hooks/useTranslation';
import { useLanguage } from '../../hooks/useLanguage';
import { useSubmitScreening } from '../../hooks/useApi';
import { useEffect } from 'react';

export default function ResultsScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { state, getSessionDuration, reset } = useScreening();
  const submitScreening = useSubmitScreening();
  const result = state.result;

  useEffect(() => {
    if (result && !submitScreening.isSuccess && !submitScreening.isPending) {
      submitScreening.mutate({
        screening_type: result.screening_type,
        responses: result.responses,
        total_score: result.total_score,
        severity: result.severity,
        safety_flag: result.safety_flag,
        recommended_action: result.recommended_action,
        language,
        session_duration_seconds: getSessionDuration(),
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const handleDone = () => {
    reset();
    router.replace('/(tabs)');
  };

  if (!result) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <Text className="text-text-secondary text-body-min">No results available</Text>
        <Pressable onPress={handleDone} className="mt-4 bg-accent rounded-xl px-6 py-3">
          <Text className="text-text-primary font-semibold">{t('common.done')}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const severityConfig = SEVERITY_CONFIG[result.severity];
  const description = severityConfig.description[language];
  const rescreenDays = severityConfig.rescreenDays;

  const actionButton = () => {
    switch (result.recommended_action) {
      case 'self_care':
        return (
          <Pressable
            onPress={() => {
              reset();
              router.replace('/(tabs)/self-care');
            }}
            className="bg-accent rounded-xl py-4 items-center"
            style={{ minHeight: 48 }}
          >
            <Text className="text-body-min font-semibold text-text-primary">
              {t('results.view_self_care')}
            </Text>
          </Pressable>
        );
      case 'tele_manas':
        return (
          <Pressable
            onPress={() => Linking.openURL('tel:14416')}
            className="rounded-xl py-4 items-center"
            style={{ minHeight: 48, backgroundColor: '#E76F51' }}
          >
            <Text className="text-body-min font-semibold text-white">
              {t('results.call_helpline')} - Tele-MANAS (14416)
            </Text>
          </Pressable>
        );
      case 'urgent_referral':
      case 'emergency':
        return (
          <Pressable
            onPress={() => Linking.openURL('tel:14416')}
            className="rounded-xl py-4 items-center"
            style={{ minHeight: 48, backgroundColor: '#E63946' }}
          >
            <Text className="text-body-min font-semibold text-white">
              {t('results.call_helpline')}
            </Text>
          </Pressable>
        );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-6 pt-8">
          <Text className="text-2xl font-bold text-text-primary text-center mb-6">
            {t('results.title')}
          </Text>

          {result.safety_flag && (
            <View className="mb-6">
              <CrisisBanner language={language} />
            </View>
          )}

          <View className="items-center mb-6">
            <SeverityBadge severity={result.severity} language={language} size="lg" />
          </View>

          <View className="bg-card rounded-xl p-5 mb-4">
            <View className="flex-row items-start gap-2">
              <Text className="text-body-min text-text-primary leading-7 flex-1">
                {description}
              </Text>
              <VoiceReadAloud text={description} language={language} />
            </View>
          </View>

          {result.safety_flag && (
            <View className="bg-card rounded-xl p-4 mb-4">
              <Text className="text-body-min text-text-primary">
                {t('results.asha_notified')}
              </Text>
            </View>
          )}

          <View className="mb-6">{actionButton()}</View>

          {rescreenDays && (
            <Text className="text-sm text-text-secondary text-center mb-6">
              {t('results.rescreen_suggestion', { days: String(rescreenDays) })}
            </Text>
          )}

          <Pressable
            onPress={handleDone}
            className="items-center justify-center rounded-xl border border-border py-4"
            style={{ minHeight: 48 }}
          >
            <Text className="text-body-min font-semibold text-text-secondary">
              {t('common.done')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
