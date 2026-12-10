import { TriangleAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

// El error se marca con icono y texto, no solo con el color
export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start gap-3 rounded-2xl border border-danger/40 bg-surface px-4 py-3"
    >
      <TriangleAlert size={18} color={colors.danger} strokeWidth={ICON_STROKE} />
      <Text className="flex-1 font-inter text-sm leading-5 text-white">{message}</Text>
    </View>
  );
}
