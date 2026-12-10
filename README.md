# Scan & Confirm · App móvil

App en Expo (SDK 57) con Expo Router y NativeWind. Registra la toma de un medicamento al escanear su tag NFC, avisa si se intenta tomar dos veces y funciona sin conexión. Se conecta al [backend](https://github.com/AndresM15/Scan-and-confirm-backend).

## Qué hace

Interfaz **DOSIS**: modo oscuro, estilo cyberpunk minimalista, tipografía Inter e iconos de trazo fino (lucide).

- **Cuenta:** registro (con confirmación de contraseña) e inicio de sesión. La sesión se guarda cifrada en el dispositivo (Keychain / Keystore) y se cierra sola cuando el token vence.
- **Tus Medicamentos (inicio):** lista los medicamentos con su tag NFC vinculado. En Android, con esta pantalla abierta basta con acercar un tag: si ya está vinculado se registra la toma; si es nuevo, se pide el nombre del medicamento y se registra.
- **Añadir nuevo medicamento:** lee un tag y lo vincula a un nombre sin registrar toma. Si el tag ya está vinculado, permite registrar la toma desde ahí (es la forma de hacerlo en iPhone).
- **Resultado:** «¡Dosis Registrada!» con vibración corta, o «Acción Bloqueada» con tres vibraciones si ya se tomó hace menos de 1 minuto (doble toma). Ambas pantallas tienen «Volver a mis medicamentos».
- **Sin conexión:** cada escaneo se guarda primero en SQLite. Si no hay red queda en cola, la doble toma se detecta en el teléfono y se envía sola al volver la conexión, sin duplicarse (`clientEventId`).
- **Historial (icono de perfil):** última toma y tomas del día, incluidas las pendientes de enviar, y cierre de sesión.

## Cómo ejecutarla

### Requisitos
- Node.js y npm.
- El backend corriendo (`npm run start:dev` en su repositorio).
- Un **celular Android con NFC** y depuración USB, o Android Studio con un emulador (el emulador no lee NFC).

> El NFC **no funciona en Expo Go**: hace falta una *development build*. En iPhone además se necesita una cuenta de desarrollador de Apple de pago.

### Primera vez

```bash
npm install
cp .env.example .env   # pon en EXPO_PUBLIC_API_URL la IP de tu computador
npx expo run:android --device
```

`EXPO_PUBLIC_API_URL` debe usar la IP de tu computador en la red local (macOS: `ipconfig getifaddr en0`), no `localhost`. El celular y el computador deben estar en la misma red Wi-Fi.

Para entrar puedes usar el usuario demo del seed del backend (ver `prisma/seed.ts`) o crear una cuenta desde la app.

### Día a día

```bash
npx expo start
```

Vuelve a ejecutar `npx expo run:android --device` solo si agregas una librería nativa o cambias `app.json`. Si cambias el `.env`, recarga la app por completo.

### Probar en el emulador

- **NFC:** en modo desarrollo, «Tus Medicamentos» y «Añadir medicamento» muestran botones para simular que se acerca un tag.
- **Sin conexión:**

```bash
adb shell svc wifi disable && adb shell svc data disable   # sin conexión
adb shell svc wifi enable && adb shell svc data enable     # vuelve la conexión
```

### Si la app no muestra tus cambios

Metro a veces deja de detectar cambios (sobre todo sin [Watchman](https://facebook.github.io/watchman/): `brew install watchman`). Reinícialo limpiando la caché:

```bash
npx expo start --clear
```

## Pruebas y revisiones

```bash
npm test             # pruebas unitarias (Jest)
npm run typecheck    # tipos (TypeScript)
npm run lint         # ESLint
npm run doctor       # compatibilidad de dependencias con el SDK
```

Las pruebas cubren la lógica que no depende del teléfono: el cliente HTTP y sus errores (incluido el 409 de doble toma), qué fallos se reintentan, la unión de datos del backend con las tomas pendientes, el formato de horas y las validaciones del login.

El CI de GitHub Actions (`.github/workflows/ci.yml`) corre tipos, lint y pruebas en cada PR hacia `QA`.

Instala paquetes siempre con `npx expo install <paquete>`, no con `npm install <paquete>`: así se usan versiones compatibles con el SDK.

## Estructura

```
src/
├── app/        # Pantallas (Expo Router): cada archivo es una ruta
├── api/        # Cliente HTTP, tipos y llamadas al backend
├── auth/       # Sesión (login, registro, token guardado)
├── components/ # Componentes reutilizables
├── config/     # Variables de entorno
├── db/         # SQLite local (tags y escaneos) y sus migraciones
├── home/       # Datos del inicio: última toma y tomas del día
├── hooks/      # Hooks compartidos
├── medications/ # Lista de medicamentos (tags vinculados)
├── nfc/        # Lectura de tags NFC
├── scan/       # Escaneo: envío, cola offline y sincronización
└── theme/      # Paleta de colores (también usada por Tailwind)
```

Las pruebas están junto al código, en carpetas `__tests__/`.

## Flujo de Trabajo y Ramas 

* **main:** Código estable listo para producción.
* **QA:** Rama de integración y pruebas. Todo el trabajo del equipo se une aquí primero.

## Reglas para Pull Requests (PR)

1. Nunca hacer commits directos a `main` ni a `QA`.
2. Todo desarrollo debe hacerse en una rama nueva que incluya el ID de Jira (Ejemplo: `feature/SCRUM-7-RF-01`).
3. Al terminar, abrir un Pull Request (PR) apuntando hacia la rama **`QA`**.
4. El PR debe ser revisado y aprobado por el Líder de Integración antes de hacer merge.
5. El código debe compilar correctamente y no tener errores para ser aceptado.