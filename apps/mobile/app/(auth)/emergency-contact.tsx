import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import { OnboardingStep } from '../../components/OnboardingStep';
import { PhoneInput } from '../../components/PhoneInput';
import { VoiceReadAloud } from '../../components/VoiceReadAloud';
import { useTranslation } from '../../hooks/useTranslation';
import { useUpdateEmergencyContact } from '../../hooks/useApi';
import { useLanguage } from '../../hooks/useLanguage';

export default function EmergencyContactScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const updateContact = useUpdateEmergencyContact();
  const [phone, setPhone] = useState('');

  const handleNext = async () => {
    if (phone.length === 10) {
      try {
        await updateContact.mutateAsync(phone);
      } catch {
        Alert.alert('Error', 'Failed to save contact. Please try again.');
        return;
      }
    }
    router.push('/(auth)/asha-link');
  };

  return (
    <OnboardingStep
      step={4}
      totalSteps={6}
      title={t('onboarding.emergency_title')}
      onNext={handleNext}
      nextDisabled={updateContact.isPending}
      onBack={() => router.back()}
      showSkip
      onSkip={() => router.push('/(auth)/asha-link')}
    >
      <View>
        <View className="flex-row items-center gap-2 mb-6">
          <Text className="text-body-min text-text-secondary flex-1">
            {t('onboarding.emergency_subtitle')}
          </Text>
          <VoiceReadAloud text={t('onboarding.emergency_subtitle')} language={language} />
        </View>

        <PhoneInput
          value={phone}
          onChangeText={setPhone}
          label={t('onboarding.emergency_title')}
        />
      </View>
    </OnboardingStep>
  );
}
