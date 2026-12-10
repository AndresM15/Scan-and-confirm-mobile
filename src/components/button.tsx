import { ActivityIndicator, Pressable, Text } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary';
  // Para pantallas con fondo de color, que necesitan otros colores
  className?: string;
  textClassName?: string;
}

export function Button({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  className,
  textClassName,
}: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading }}
      className={`items-center rounded-xl px-5 py-3.5 active:opacity-80 ${
        className ?? (primary ? 'bg-slate-900' : 'border border-slate-300 bg-white')
      } ${loading ? 'opacity-60' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={primary ? '#fff' : '#0f172a'} />
      ) : (
        <Text
          className={`text-base font-semibold ${
            textClassName ?? (primary ? 'text-white' : 'text-slate-900')
          }`}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
