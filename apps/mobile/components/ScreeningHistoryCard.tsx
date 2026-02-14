import { Pressable, View, Text } from 'react-native';
import type { Screening, Language } from '@manasbridge/shared';
import { SeverityBadge } from './SeverityBadge';

interface ScreeningHistoryCardProps {
  screening: Screening;
  language: Language;
  onPress: () => void;
}

export function ScreeningHistoryCard({
  screening,
  language,
  onPress,
}: ScreeningHistoryCardProps) {
  const date = new Date(screening.created_at);
  const dateStr = date.toLocaleDateString(language === 'en' ? 'en-IN' : `${language}-IN`, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString(language === 'en' ? 'en-IN' : `${language}-IN`, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Pressable
      onPress={onPress}
      className="bg-card rounded-xl p-4 mx-4 mb-3"
      style={{ minHeight: 48 }}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-body-min font-semibold text-text-primary">
          {screening.screening_type === 'PHQ9' ? 'PHQ-9' : 'GAD-7'}
        </Text>
        <SeverityBadge severity={screening.severity} language={language} size="sm" />
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm text-text-secondary">{dateStr}</Text>
        <Text className="text-sm text-text-muted">{timeStr}</Text>
      </View>
      {screening.safety_flag && (
        <View className="mt-2 rounded-lg px-2 py-1" style={{ backgroundColor: '#E6394620' }}>
          <Text className="text-sm" style={{ color: '#E63946' }}>
            Safety flag triggered
          </Text>
        </View>
      )}
    </Pressable>
  );
}
