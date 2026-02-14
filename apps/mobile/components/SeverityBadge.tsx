import { View, Text } from 'react-native';
import type { Severity, Language } from '@manasbridge/shared';
import { SEVERITY_CONFIG } from '@manasbridge/shared';

interface SeverityBadgeProps {
  severity: Severity;
  language: Language;
  size?: 'sm' | 'md' | 'lg';
}

export function SeverityBadge({ severity, language, size = 'md' }: SeverityBadgeProps) {
  const config = SEVERITY_CONFIG[severity];
  const label = config.label[language];

  const sizeStyles = {
    sm: { paddingHorizontal: 8, paddingVertical: 2, fontSize: 12 },
    md: { paddingHorizontal: 12, paddingVertical: 4, fontSize: 14 },
    lg: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 18 },
  };

  const s = sizeStyles[size];

  return (
    <View
      style={{
        backgroundColor: config.color + '20',
        borderColor: config.color,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: s.paddingHorizontal,
        paddingVertical: s.paddingVertical,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: config.color, fontSize: s.fontSize, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}
