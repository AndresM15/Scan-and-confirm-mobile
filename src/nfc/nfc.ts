import { Platform } from 'react-native';
import NfcManager, { NfcEvents, NfcTech, type TagEvent } from 'react-native-nfc-manager';

export type NfcAvailability = 'ready' | 'disabled' | 'unsupported';

// Tecnologías aceptadas: cualquier tag común sirve, solo se lee su identificador
const TECHS: NfcTech[] =
  Platform.OS === 'ios'
    ? [NfcTech.Ndef, NfcTech.MifareIOS, NfcTech.Iso15693IOS, NfcTech.FelicaIOS]
    : [
        NfcTech.Ndef,
        NfcTech.NfcA,
        NfcTech.NfcB,
        NfcTech.NfcF,
        NfcTech.NfcV,
        NfcTech.IsoDep,
        NfcTech.MifareClassic,
        NfcTech.MifareUltralight,
      ];

let started = false;

export async function getNfcAvailability(): Promise<NfcAvailability> {
  try {
    if (!(await NfcManager.isSupported())) return 'unsupported';
    if (!started) {
      await NfcManager.start();
      started = true;
    }
    return (await NfcManager.isEnabled()) ? 'ready' : 'disabled';
  } catch {
    return 'unsupported';
  }
}

export function openNfcSettings() {
  return NfcManager.goToNfcSetting();
}

export class NfcReadCancelled extends Error {}

// Espera a que el usuario acerque un tag y devuelve su identificador en
// hexadecimal y mayúsculas, p. ej. "04A224B2C35A80"
export async function readTagId(): Promise<string> {
  try {
    await NfcManager.requestTechnology(TECHS, {
      alertMessage: 'Acerca el teléfono al tag del medicamento',
    });
    const tag = await NfcManager.getTag();
    if (!tag?.id) {
      throw new Error('No se pudo leer el identificador del tag.');
    }
    return tag.id.toUpperCase();
  } catch (error) {
    // requestTechnology se rechaza también cuando se cancela la lectura
    if (error instanceof Error && error.message.includes('identificador')) {
      throw error;
    }
    throw new NfcReadCancelled();
  } finally {
    await NfcManager.cancelTechnologyRequest().catch(() => undefined);
  }
}

export function cancelTagRead() {
  return NfcManager.cancelTechnologyRequest().catch(() => undefined);
}

// Android: mientras la pantalla está abierta, cualquier tag que se acerque se
// entrega a onTag sin tocar ningún botón. Devuelve la función para dejar de escuchar.
// En iOS no existe esta lectura pasiva: hay que usar readTagId().
export function listenForTags(onTag: (nfcTagId: string) => void): () => void {
  NfcManager.setEventListener(NfcEvents.DiscoverTag, (tag: TagEvent) => {
    if (tag.id) onTag(tag.id.toUpperCase());
  });
  NfcManager.registerTagEvent().catch(() => undefined);
  return () => {
    NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
    NfcManager.unregisterTagEvent().catch(() => undefined);
  };
}

export const supportsTagListening = Platform.OS === 'android';
