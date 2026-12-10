import { Nfc } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

// Cabecera de marca: icono NFC y «DOSIS» centrados
export function BrandHeader() {
  return (
    <View className="h-16 flex-row items-center justify-center gap-2">
      <Nfc size={18} color={colors.cyan} strokeWidth={ICON_STROKE} />
      <Text className="font-inter-semibold text-xs uppercase tracking-[2.6px] text-muted">
        Dosis
      </Text>
    </View>
  );
}
