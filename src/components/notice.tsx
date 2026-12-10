import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

interface NoticeProps {
  tone: 'success' | 'danger';
  title: string;
  description: string;
}

// Aviso tipo notificación del sistema, arriba de las pantallas de resultado
export function Notice({ tone, title, description }: NoticeProps) {
  const Icon = tone === 'success' ? CircleCheck : TriangleAlert;
  return (
    <View
      accessibilityRole="alert"
      className="mx-3 mt-2 gap-2 rounded-3xl border border-notice bg-surface p-[18px]"
      style={{ boxShadow: '0px 12px 32px rgba(0, 0, 0, 0.4)' }}
    >
      <View className="flex-row items-center gap-2">
        <Icon
          size={16}
          color={tone === 'success' ? colors.neon : colors.danger}
          strokeWidth={ICON_STROKE}
        />
        <Text className="flex-1 font-inter-semibold text-[11px] uppercase tracking-[1.3px] text-muted">
          Dosis
        </Text>
        <Text className="font-inter text-[11px] text-meta">ahora</Text>
      </View>
      <View className="gap-[5px]">
        <Text className="font-inter-bold text-base leading-5 text-white">{title}</Text>
        <Text className="font-inter text-sm leading-5 text-muted">{description}</Text>
      </View>
    </View>
  );
}
