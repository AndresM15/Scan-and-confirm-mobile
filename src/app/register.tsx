import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import {
  MIN_PASSWORD_LENGTH,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '@/auth/validation';
import { AuthLink } from '@/components/auth-link';
import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { Screen } from '@/components/screen';
import { ScreenTitle } from '@/components/screen-title';
import { TextField } from '@/components/text-field';

type Field = 'email' | 'password' | 'confirmation';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const clear = (field: Field) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  async function submit() {
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    };
    setErrors(nextErrors);
    setServerError(null);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      // El nombre es opcional en el backend
      await signUp(email.trim(), password, name.trim() || undefined);
    } catch (error) {
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <Screen keyboard>
      <BrandHeader />
      <View className="gap-[26px] pt-[52px]">
        <ScreenTitle
          title="Crea tu cuenta"
          description="Empieza a organizar tus medicamentos en DOSIS."
        />

        <ErrorBanner message={serverError} />

        <Card className="gap-3.5">
          <TextField
            label="Nombre completo"
            value={name}
            onChangeText={setName}
            placeholder="Tu nombre"
            autoComplete="name"
            textContentType="name"
          />
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              clear('email');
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
              clear('password');
            }}
            error={errors.password}
            placeholder="Crea una contraseña"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            accessibilityHint={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
          />
          <TextField
            label="Confirmar contraseña"
            value={confirmation}
            onChangeText={(value) => {
              setConfirmation(value);
              clear('confirmation');
            }}
            error={errors.confirmation}
            placeholder="Repite tu contraseña"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={submit}
          />
          <View className="pt-1.5">
            <Button title="Crear cuenta" onPress={submit} loading={loading} />
          </View>
        </Card>

        <AuthLink question="¿Ya tienes cuenta?" label="Inicia sesión" href="/login" />
      </View>
    </Screen>
  );
}
