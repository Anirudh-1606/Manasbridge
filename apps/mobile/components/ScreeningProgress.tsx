import { View, Text } from 'react-native';
import type { ScreeningType } from '@manasbridge/shared';

interface ScreeningProgressProps {
  currentQuestion: number;
  totalQuestions: number;
  screeningType: ScreeningType;
}

export function ScreeningProgress({
  currentQuestion,
  totalQuestions,
  screeningType,
}: ScreeningProgressProps) {
  const progress = totalQuestions > 0 ? currentQuestion / totalQuestions : 0;

  return (
    <View className="px-4 py-2">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-sm text-text-secondary">{screeningType}</Text>
        <Text className="text-sm text-text-secondary">
          Q{currentQuestion}/{totalQuestions}
        </Text>
      </View>
      <View className="h-2 rounded-full bg-border overflow-hidden">
        <View
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.min(progress * 100, 100)}%` }}
        />
      </View>
    </View>
  );
}
