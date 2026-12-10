import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ScreenProps {
  children: ReactNode;
  // Acción fija abajo (botón principal), por encima del área segura
  footer?: ReactNode;
  // Para formularios: el contenido sube con el teclado
  keyboard?: boolean;
  scroll?: boolean;
}

// Contenedor de todas las pantallas: fondo oscuro, márgenes de 24 px y
// desplazamiento cuando el contenido no cabe
export function Screen({ children, footer, keyboard = false, scroll = true }: ScreenProps) {
  const body = scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName="flex-grow px-6 pb-6"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1 px-6 pb-6">{children}</View>
  );

  return (
    <SafeAreaView className="flex-1 bg-bg">
      {keyboard ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
      {footer ? <View className="px-6 pb-4 pt-2">{footer}</View> : null}
    </SafeAreaView>
  );
}
