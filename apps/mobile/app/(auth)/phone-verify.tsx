import { useState } from 'react';
import { View, Text, TextInput, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { OnboardingStep } from '../../components/OnboardingStep';
import { PhoneInput } from '../../components/PhoneInput';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';

export default function PhoneVerifyScreen() {
  const { t } = useTranslation();
  const { login, devLogin } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOtp = async () => {
    if (phone.length !== 10) return;
    setIsLoading(true);
    try {
      if (__DEV__) {
        setOtpSent(true);
      } else {
        // Firebase phone auth would go here
        setOtpSent(true);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (otp.length < 4) return;
    setIsLoading(true);
    try {
      if (__DEV__) {
        await devLogin();
      } else {
        // In production: confirm OTP with Firebase, get ID token, call login()
        await devLogin();
      }
      router.push('/(auth)/profile-basic');
    } catch (err) {
      Alert.alert('Error', 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <OnboardingStep
      step={2}
      totalSteps={6}
      title={t('onboarding.phone_title')}
      onNext={otpSent ? handleVerify : handleSendOtp}
      nextLabel={otpSent ? t('onboarding.verify') : t('onboarding.send_otp')}
      nextDisabled={otpSent ? otp.length < 4 : phone.length !== 10}
      onBack={() => router.back()}
    >
      <View>
        <Text className="text-body-min text-text-secondary mb-6">
          {t('onboarding.phone_subtitle')}
        </Text>

        <PhoneInput
          value={phone}
          onChangeText={setPhone}
          label={t('onboarding.phone_title')}
        />

        {otpSent && (
          <View className="mt-4">
            <Text className="text-body-min text-text-secondary mb-2">
              {t('onboarding.enter_otp')}
            </Text>
            <TextInput
              value={otp}
              onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="Enter OTP"
              placeholderTextColor="#6B5E80"
              keyboardType="number-pad"
              maxLength={6}
              className="rounded-xl border border-border bg-card px-4 text-body-min text-text-primary text-center tracking-widest"
              style={{ minHeight: 48, fontSize: 24, letterSpacing: 8 }}
            />
          </View>
        )}

        {isLoading && (
          <ActivityIndicator size="large" color="#7C4DBC" className="mt-6" />
        )}
      </View>
    </OnboardingStep>
  );
}
