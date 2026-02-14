import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import { OnboardingStep } from '../../components/OnboardingStep';
import { PhoneInput } from '../../components/PhoneInput';
import { useTranslation } from '../../hooks/useTranslation';
import { useUpdateAshaWorker } from '../../hooks/useApi';

export default function AshaLinkScreen() {
  const { t } = useTranslation();
  const updateAsha = useUpdateAshaWorker();
  const [phone, setPhone] = useState('');

  const handleNext = async () => {
    if (phone.length === 10) {
      try {
        await updateAsha.mutateAsync(phone);
      } catch {
        Alert.alert('Error', 'Failed to link ASHA worker. Please try again.');
        return;
      }
    }
    router.push('/(auth)/consent');
  };

  return (
    <OnboardingStep
      step={5}
      totalSteps={6}
      title={t('onboarding.asha_title')}
      onNext={handleNext}
      nextDisabled={updateAsha.isPending}
      onBack={() => router.back()}
      showSkip
      onSkip={() => router.push('/(auth)/consent')}
    >
      <View>
        <Text className="text-body-min text-text-secondary mb-6">
          {t('onboarding.asha_subtitle')}
        </Text>

        <PhoneInput
          value={phone}
          onChangeText={setPhone}
          label={t('onboarding.asha_title')}
        />
      </View>
    </OnboardingStep>
  );
}
