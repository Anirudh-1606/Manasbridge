import { View, Text, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { OnboardingStep } from '../../components/OnboardingStep';
import { VoiceReadAloud } from '../../components/VoiceReadAloud';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { setOnboardingComplete } from '../../lib/storage';

export default function ConsentScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { setOnboardingDone } = useAuth();

  const handleAgree = async () => {
    await setOnboardingComplete(true);
    setOnboardingDone();
    router.replace('/(tabs)');
  };

  const consentText = t('onboarding.consent_text');

  return (
    <OnboardingStep
      step={6}
      totalSteps={6}
      title={t('onboarding.consent_title')}
      onNext={handleAgree}
      nextLabel={t('onboarding.i_agree')}
      onBack={() => router.back()}
    >
      <View className="flex-1">
        <View className="flex-row items-center justify-end mb-4">
          <VoiceReadAloud text={consentText} language={language} />
        </View>

        <ScrollView className="flex-1 bg-card rounded-xl p-4">
          <Text className="text-body-min text-text-primary leading-7">
            {consentText}
          </Text>
        </ScrollView>
      </View>
    </OnboardingStep>
  );
}
