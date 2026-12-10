import { router, type Href } from 'expo-router';
import { Text, View } from 'react-native';

// «¿No tienes cuenta? Regístrate» bajo los formularios de acceso.
// Se usa Text con onPress: NativeWind no aplica className al Link de expo-router.
export function AuthLink({ question, label, href }: { question: string; label: string; href: Href }) {
  return (
    <View className="flex-row flex-wrap justify-center gap-1">
      <Text className="font-inter text-sm leading-5 text-muted">{question}</Text>
      <Text
        accessibilityRole="link"
        onPress={() => router.replace(href)}
        suppressHighlighting
        className="font-inter-semibold text-sm leading-5 text-cyan"
      >
        {label}
      </Text>
    </View>
  );
}
