import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { MIN_PASSWORD_LENGTH, validateEmail, validatePassword } from '@/auth/validation';
import { Button } from '@/components/button';
import { ErrorBanner } from '@/components/error-banner';
import { TextField } from '@/components/text-field';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(nextErrors);
    setServerError(null);
    if (nextErrors.email || nextErrors.password) return;

    setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim() || undefined);
    } catch (error) {
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center gap-6 px-6 py-10"
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-2">
            <Text className="text-3xl font-bold text-slate-900">Crear cuenta</Text>
            <Text className="text-base text-slate-500">
              Tu historial de tomas queda asociado a esta cuenta.
            </Text>
          </View>

          <ErrorBanner message={serverError} />

          <View className="gap-4">
            <TextField
              label="Nombre (opcional)"
              value={name}
              onChangeText={setName}
              autoComplete="name"
              textContentType="name"
            />
            <TextField
              label="Correo"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
              error={errors.email}
              placeholder="tu@correo.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <TextField
              label="Contraseña"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setErrors((current) => ({ ...current, password: undefined }));
              }}
              error={errors.password}
              placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              onSubmitEditing={submit}
            />
          </View>

          <Button title="Crear cuenta" onPress={submit} loading={loading} />

          <View className="flex-row justify-center gap-1">
            <Text className="text-slate-500">¿Ya tienes cuenta?</Text>
            <Link href="/login" replace className="font-semibold text-slate-900">
              Inicia sesión
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
