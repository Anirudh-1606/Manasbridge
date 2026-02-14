import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import type { Gender } from '@manasbridge/shared';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTranslation } from '../../hooks/useTranslation';
import { useUpdateProfile } from '../../hooks/useApi';
import { useLanguage } from '../../hooks/useLanguage';

export default function ProfileBasicScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const updateProfile = useUpdateProfile();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');

  const isValid = name.trim().length > 0 && age.length > 0 && gender !== null;

  const handleNext = async () => {
    if (!isValid || !gender) return;
    try {
      await updateProfile.mutateAsync({
        name: name.trim(),
        age: parseInt(age, 10),
        gender,
        language,
        district: district.trim(),
        state: state.trim(),
      });
      router.push('/(auth)/emergency-contact');
    } catch {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    }
  };

  const genderOptions: Array<{ value: Gender; labelKey: string }> = [
    { value: 'male', labelKey: 'onboarding.male' },
    { value: 'female', labelKey: 'onboarding.female' },
    { value: 'other', labelKey: 'onboarding.other' },
  ];

  return (
    <OnboardingStep
      step={3}
      totalSteps={6}
      title={t('onboarding.profile_title')}
      onNext={handleNext}
      nextDisabled={!isValid || updateProfile.isPending}
      onBack={() => router.back()}
    >
      <View className="gap-4">
        <View>
          <Text className="text-body-min text-text-secondary mb-2">{t('onboarding.name')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('onboarding.name')}
            placeholderTextColor="#6B5E80"
            className="rounded-xl border border-border bg-card px-4 text-body-min text-text-primary"
            style={{ minHeight: 48 }}
          />
        </View>

        <View>
          <Text className="text-body-min text-text-secondary mb-2">{t('onboarding.age')}</Text>
          <TextInput
            value={age}
            onChangeText={(text) => setAge(text.replace(/[^0-9]/g, '').slice(0, 3))}
            placeholder={t('onboarding.age')}
            placeholderTextColor="#6B5E80"
            keyboardType="number-pad"
            maxLength={3}
            className="rounded-xl border border-border bg-card px-4 text-body-min text-text-primary"
            style={{ minHeight: 48 }}
          />
        </View>

        <View>
          <Text className="text-body-min text-text-secondary mb-2">{t('onboarding.gender')}</Text>
          <View className="flex-row gap-3">
            {genderOptions.map(({ value, labelKey }) => (
              <Pressable
                key={value}
                onPress={() => setGender(value)}
                className={`flex-1 items-center justify-center rounded-xl border py-4 ${
                  gender === value ? 'border-accent bg-accent/20' : 'border-border bg-card'
                }`}
                style={{ minHeight: 48 }}
              >
                <Text
                  className={`text-body-min font-semibold ${
                    gender === value ? 'text-accent' : 'text-text-secondary'
                  }`}
                >
                  {t(labelKey)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View>
          <Text className="text-body-min text-text-secondary mb-2">{t('onboarding.district')}</Text>
          <TextInput
            value={district}
            onChangeText={setDistrict}
            placeholder={t('onboarding.district')}
            placeholderTextColor="#6B5E80"
            className="rounded-xl border border-border bg-card px-4 text-body-min text-text-primary"
            style={{ minHeight: 48 }}
          />
        </View>

        <View>
          <Text className="text-body-min text-text-secondary mb-2">{t('onboarding.state')}</Text>
          <TextInput
            value={state}
            onChangeText={setState}
            placeholder={t('onboarding.state')}
            placeholderTextColor="#6B5E80"
            className="rounded-xl border border-border bg-card px-4 text-body-min text-text-primary"
            style={{ minHeight: 48 }}
          />
        </View>
      </View>
    </OnboardingStep>
  );
}
