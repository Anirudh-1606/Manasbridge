import { View, Text, TextInput } from 'react-native';

interface PhoneInputProps {
  value: string;
  onChangeText: (text: string) => void;
  label: string;
  error?: string;
}

export function PhoneInput({ value, onChangeText, label, error }: PhoneInputProps) {
  return (
    <View className="mb-4">
      <Text className="text-body-min text-text-secondary mb-2">{label}</Text>
      <View className="flex-row items-center rounded-xl border border-border bg-card">
        <View className="px-4 py-4 border-r border-border">
          <Text className="text-body-min text-text-primary font-semibold">+91</Text>
        </View>
        <TextInput
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, '').slice(0, 10))}
          placeholder="Enter phone number"
          placeholderTextColor="#6B5E80"
          keyboardType="phone-pad"
          maxLength={10}
          className="flex-1 px-4 text-body-min text-text-primary"
          style={{ minHeight: 48 }}
        />
      </View>
      {error && (
        <Text className="text-sm mt-1" style={{ color: '#E63946' }}>
          {error}
        </Text>
      )}
    </View>
  );
}
