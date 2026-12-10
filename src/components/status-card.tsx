import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

// Aviso pequeño dentro de una pantalla (sin conexión, tomas pendientes, NFC)
export function StatusCard({
  icon: Icon,
  text,
  children,
}: {
  icon: LucideIcon;
  text: string;
  children?: ReactNode;
}) {
  return (
    <View className="gap-3 rounded-2xl border border-cyan/[0.22] bg-surface px-4 py-3.5">
      <View className="flex-row items-start gap-3">
        <Icon size={18} color={colors.cyan} strokeWidth={ICON_STROKE} />
        <Text className="flex-1 font-inter text-sm leading-5 text-muted">{text}</Text>
      </View>
      {children}
    </View>
  );
}
