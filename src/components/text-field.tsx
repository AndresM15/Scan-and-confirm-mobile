import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export function TextField({ label, error, ...input }: TextFieldProps) {
  return (
    <View className="gap-2">
      <Text className="font-inter-semibold text-sm leading-[18px] text-white">{label}</Text>
      <TextInput
        className={`h-12 rounded-xl border bg-bg px-3.5 font-inter text-sm text-white ${
          error ? 'border-danger' : 'border-field'
        }`}
        placeholderTextColor={colors.placeholder}
        selectionColor={colors.cyan}
        cursorColor={colors.cyan}
        accessibilityLabel={label}
        {...input}
      />
      {error ? (
        <Text className="font-inter text-[13px] leading-[18px] text-danger">{error}</Text>
      ) : null}
    </View>
  );
}
