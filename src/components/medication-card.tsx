import { Link, PillBottle, TriangleAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, ICON_STROKE } from '@/theme';

import { BlisterIcon } from './blister-icon';

interface MedicationCardProps {
  name: string;
  nfcTagId: string | null;
  // Solo cambia el dibujo del icono, para distinguir tarjetas seguidas
  icon?: 'bottle' | 'blister';
}

export function MedicationCard({ name, nfcTagId, icon = 'bottle' }: MedicationCardProps) {
  const Icon = icon === 'bottle' ? PillBottle : BlisterIcon;
  return (
    <View className="min-h-28 flex-row items-center gap-4 rounded-[20px] border border-cyan/[0.22] bg-surface p-5">
      <View className="flex-1 gap-1.5">
        <Text className="font-inter-semibold text-lg leading-[22.5px] tracking-[-0.35px] text-white">
          {name}
        </Text>
        {nfcTagId ? (
          <View className="flex-row items-center gap-1.5">
            <Link size={12} color={colors.cyan} strokeWidth={ICON_STROKE} />
            <Text className="flex-1 font-inter text-xs leading-[18px] text-cyan">
              Tag NFC: {nfcTagId} vinculado
            </Text>
          </View>
        ) : (
          <View className="flex-row items-center gap-1.5">
            <TriangleAlert size={12} color={colors.muted} strokeWidth={ICON_STROKE} />
            <Text className="font-inter text-xs leading-[18px] text-muted">
              Sin tag NFC vinculado
            </Text>
          </View>
        )}
      </View>
      <Icon size={30} color={colors.cyan} strokeWidth={ICON_STROKE} />
    </View>
  );
}
