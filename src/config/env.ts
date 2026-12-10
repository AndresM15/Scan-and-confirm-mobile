// Las variables EXPO_PUBLIC_* se incrustan al compilar: tras cambiar el .env hay
// que recargar la app por completo (r en la terminal de Expo).
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    'Falta EXPO_PUBLIC_API_URL. Copia .env.example a .env y pon la URL del backend.',
  );
}

export const env = {
  // Sin la barra final, para construir rutas como `${apiUrl}/doses/scan`
  apiUrl: apiUrl.replace(/\/+$/, ''),
};
