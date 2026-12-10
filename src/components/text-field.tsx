import { Text, TextInput, View, type TextInputProps } from 'react-native';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export function TextField({ label, error, ...input }: TextFieldProps) {
  return (
    <View className="gap-1.5">
      <Text className="font-medium text-slate-700">{label}</Text>
      <TextInput
        className={`rounded-xl border bg-white px-4 py-3 text-base text-slate-900 ${
          error ? 'border-red-500' : 'border-slate-300'
        }`}
        placeholderTextColor="#94a3b8"
        accessibilityLabel={label}
        {...input}
      />
      {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
    </View>
  );
}
