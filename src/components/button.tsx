import { ActivityIndicator, Pressable, Text } from 'react-native';

import { colors } from '@/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  // primary: borde y texto cian · secondary: acción menor en gris
  variant?: 'primary' | 'secondary';
}

// Botón del diseño: sin relleno, 56 px de alto y radio de 14 px
export function Button({ title, onPress, loading = false, variant = 'primary' }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading }}
      className={`h-14 items-center justify-center rounded-[14px] border px-5 active:bg-cyan/10 ${
        primary ? 'border-cyan' : 'border-field'
      } ${loading ? 'opacity-60' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.cyan : colors.muted} />
      ) : (
        <Text
          className={`font-inter-semibold text-[15px] leading-5 ${
            primary ? 'text-cyan' : 'text-muted'
          }`}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
