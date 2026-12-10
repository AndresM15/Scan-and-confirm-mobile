import { Text, View } from 'react-native';

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3"
    >
      <Text className="text-red-700">{message}</Text>
    </View>
  );
}
