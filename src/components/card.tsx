import type { ReactNode } from 'react';
import { View } from 'react-native';

// Tarjetas y formularios: superficie con borde cian al 22 %
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-[20px] border border-cyan/[0.22] bg-surface p-5 ${className}`}>
      {children}
    </View>
  );
}
