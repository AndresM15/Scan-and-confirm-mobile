import { Text, View } from 'react-native';

// Título de pantalla alineado a la izquierda, con descripción opcional
export function ScreenTitle({ title, description }: { title: string; description?: string }) {
  return (
    <View className="gap-2">
      <Text
        accessibilityRole="header"
        className="font-inter-bold text-[28px] leading-[34px] tracking-[-1px] text-white"
      >
        {title}
      </Text>
      {description ? (
        <Text className="font-inter text-sm leading-5 text-muted">{description}</Text>
      ) : null}
    </View>
  );
}
