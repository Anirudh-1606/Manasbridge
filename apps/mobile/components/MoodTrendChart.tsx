import { View, Text } from 'react-native';
import type { Screening, Language } from '@manasbridge/shared';
import { SEVERITY_CONFIG } from '@manasbridge/shared';
import { getSeverityColor } from '../constants/theme';

interface MoodTrendChartProps {
  screenings: Screening[];
  language: Language;
}

export function MoodTrendChart({ screenings, language }: MoodTrendChartProps) {
  if (screenings.length === 0) {
    return null;
  }

  const sorted = [...screenings].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  const maxScore = Math.max(...sorted.map((s) => s.total_score), 1);

  return (
    <View className="bg-card rounded-xl p-4 mx-4 mb-4">
      <Text className="text-body-min font-semibold text-text-primary mb-4">
        {SEVERITY_CONFIG.minimal.label[language] ? 'Mood Trend' : 'Mood Trend'}
      </Text>
      <View className="flex-row items-end justify-between" style={{ height: 120 }}>
        {sorted.slice(-10).map((screening, index) => {
          const height = Math.max((screening.total_score / maxScore) * 100, 8);
          const color = getSeverityColor(screening.severity);
          const date = new Date(screening.created_at);
          const label = `${date.getDate()}/${date.getMonth() + 1}`;

          return (
            <View key={screening._id ?? index} className="items-center flex-1 mx-0.5">
              <View
                style={{
                  height,
                  backgroundColor: color,
                  borderRadius: 4,
                  width: '70%',
                  minWidth: 8,
                }}
              />
              <Text className="text-xs text-text-muted mt-1" numberOfLines={1}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
