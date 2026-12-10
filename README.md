# Scan & Confirm · App móvil

App en Expo (SDK 57) con Expo Router y NativeWind. Registra la toma de un medicamento al escanear su tag NFC y se conecta al [backend](https://github.com/AndresM15/Scan-and-confirm-backend).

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

Para entrar puedes usar el usuario demo del seed del backend (ver `prisma/seed.ts`) o crear una cuenta desde la app. La sesión se guarda cifrada en el dispositivo y se cierra sola cuando el token vence.

El emulador no tiene NFC: en modo desarrollo la pantalla "Registrar toma" muestra botones para simular el escaneo de dos tags de prueba. La primera vez que se escanea un tag, la app pide el nombre del medicamento y lo recuerda.

Cada escaneo se guarda primero en el teléfono (SQLite). Si no hay conexión, queda en cola y se envía solo cuando vuelve la red o al abrir la app; el inicio muestra cuántas tomas están pendientes. Para probarlo en el emulador:

```bash
adb shell svc wifi disable && adb shell svc data disable   # sin conexión
adb shell svc wifi enable && adb shell svc data enable     # vuelve la conexión
```

### Día a día

```bash
npx expo start
```

Vuelve a ejecutar `npx expo run:android --device` solo si agregas una librería nativa o cambias `app.json`. Si cambias el `.env`, recarga la app por completo.

### Revisiones antes de un PR

```bash
npm run typecheck
npm run lint
npm run doctor
```

Instala paquetes siempre con `npx expo install <paquete>`, no con `npm install <paquete>`: así se usan versiones compatibles con el SDK.

## Estructura

```
src/
├── app/        # Pantallas (Expo Router): cada archivo es una ruta
├── api/        # Cliente HTTP, tipos y llamadas al backend
├── auth/       # Sesión (login, registro, token guardado)
├── components/ # Componentes reutilizables
├── home/       # Datos del inicio: última toma y tomas del día
├── hooks/      # Hooks compartidos
├── db/         # SQLite local (tags conocidos) y sus migraciones
├── nfc/        # Lectura de tags NFC
├── scan/       # Escaneo: envío, cola offline y sincronización
└── config/     # Variables de entorno
```

## Flujo de Trabajo y Ramas 

* **main:** Código estable listo para producción.
* **QA:** Rama de integración y pruebas. Todo el trabajo del equipo se une aquí primero.

## Reglas para Pull Requests (PR)

1. Nunca hacer commits directos a `main` ni a `QA`.
2. Todo desarrollo debe hacerse en una rama nueva que incluya el ID de Jira (Ejemplo: `feature/SCRUM-7-RF-01`).
3. Al terminar, abrir un Pull Request (PR) apuntando hacia la rama **`QA`**.
4. El PR debe ser revisado y aprobado por el Líder de Integración antes de hacer merge.
5. El código debe compilar correctamente y no tener errores para ser aceptado.