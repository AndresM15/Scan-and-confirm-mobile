import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { validateEmail } from '@/auth/validation';
import { AuthLink } from '@/components/auth-link';
import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { Screen } from '@/components/screen';
import { ScreenTitle } from '@/components/screen-title';
import { TextField } from '@/components/text-field';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const nextErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'Escribe tu contraseña.',
    };
    setErrors(nextErrors);
    setServerError(null);
    if (nextErrors.email || nextErrors.password) return;

    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (error) {
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <Screen keyboard>
      <BrandHeader />
      <View className="gap-[26px] pt-24">
        <ScreenTitle
          title="Inicia sesión"
          description="Accede a tus medicamentos e historial de tomas."
        />

        <ErrorBanner message={serverError} />

        <Card className="gap-3.5">
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            error={errors.email}
            placeholder="nombre@ejemplo.com"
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
            placeholder="Introduce tu contraseña"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={submit}
          />
          <View className="pt-1.5">
            <Button title="Iniciar sesión" onPress={submit} loading={loading} />
          </View>
        </Card>

        <AuthLink question="¿No tienes cuenta?" label="Regístrate" href="/register" />
      </View>
    </Screen>
  );
}
