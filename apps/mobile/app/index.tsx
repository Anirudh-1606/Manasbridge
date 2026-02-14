import { View, Text } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#12081F' }}>
      <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' }}>ManasBridge</Text>
      <Text style={{ color: '#7C4DBC', fontSize: 16, marginTop: 8 }}>
        Voice-first mental health screening
      </Text>
    </View>
  );
}
