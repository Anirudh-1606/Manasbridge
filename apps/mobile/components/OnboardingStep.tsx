import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';
import { VoiceReadAloud } from './VoiceReadAloud';
import { useTranslation } from '../hooks/useTranslation';

interface OnboardingStepProps {
  step: number;
  totalSteps: number;
  title: string;
  children: ReactNode;
  onNext?: () => void;
  onBack?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  showSkip?: boolean;
  onSkip?: () => void;
}

function ProgressDots({ current, total }: { current: number; total: number }) {
  return (
    <View className="flex-row items-center justify-center gap-2 py-4">
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          className={`h-2 rounded-full ${
            i + 1 === current ? 'w-6 bg-accent' : 'w-2 bg-border'
          }`}
        />
      ))}
    </View>
  );
}

export function OnboardingStep({
  step,
  totalSteps,
  title,
  children,
  onNext,
  onBack,
  nextLabel,
  nextDisabled = false,
  showSkip = false,
  onSkip,
}: OnboardingStepProps) {
  const { t, language } = useTranslation();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ProgressDots current={step} total={totalSteps} />

      <View className="flex-1 px-6">
        <View className="flex-row items-center gap-2 mb-6">
          <Text className="text-2xl font-bold text-text-primary flex-1">{title}</Text>
          <VoiceReadAloud text={title} language={language} />
        </View>

        <View className="flex-1">{children}</View>

        <View className="flex-row gap-3 pb-4">
          {onBack && (
            <Pressable
              onPress={onBack}
              className="flex-1 items-center justify-center rounded-xl border border-border py-4"
              style={{ minHeight: 48 }}
            >
              <Text className="text-body-min font-semibold text-text-secondary">
                {t('common.back')}
              </Text>
            </Pressable>
          )}
          {showSkip && onSkip && (
            <Pressable
              onPress={onSkip}
              className="flex-1 items-center justify-center rounded-xl border border-border py-4"
              style={{ minHeight: 48 }}
            >
              <Text className="text-body-min font-semibold text-text-secondary">
                {t('common.skip')}
              </Text>
            </Pressable>
          )}
          {onNext && (
            <Pressable
              onPress={onNext}
              disabled={nextDisabled}
              className={`flex-1 items-center justify-center rounded-xl py-4 ${
                nextDisabled ? 'bg-border' : 'bg-accent'
              }`}
              style={{ minHeight: 48 }}
            >
              <Text
                className={`text-body-min font-semibold ${
                  nextDisabled ? 'text-text-muted' : 'text-text-primary'
                }`}
              >
                {nextLabel ?? t('common.next')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
