import { View, Text } from 'react-native';

interface TranscriptBubbleProps {
  text: string;
  isUser: boolean;
}

export function TranscriptBubble({ text, isUser }: TranscriptBubbleProps) {
  return (
    <View
      className={`max-w-[80%] rounded-2xl px-4 py-3 mb-2 ${
        isUser ? 'self-end' : 'self-start'
      }`}
      style={{
        backgroundColor: isUser ? '#2A5D3C' : '#3D2A5C',
        borderBottomRightRadius: isUser ? 4 : 16,
        borderBottomLeftRadius: isUser ? 16 : 4,
      }}
    >
      <Text className="text-body-min text-white">{text}</Text>
    </View>
  );
}
