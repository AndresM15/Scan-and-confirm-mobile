import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, Text } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

export function BackLink({ label = 'Volver' }: { label?: string }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      className="-ml-1 flex-row items-center self-start py-2 pr-3"
      hitSlop={8}
    >
      <ChevronLeft size={20} color={colors.cyan} strokeWidth={ICON_STROKE} />
      <Text className="font-inter-semibold text-sm text-cyan">{label}</Text>
    </Pressable>
  );
}
