import * as FileSystem from 'expo-file-system/legacy';

/**
 * Persiste uma foto temporária (cache da câmera/galeria) em armazenamento estável,
 * para que a URI continue válida após reinícios do app (usada no histórico da OS).
 */

const PHOTO_DIR = FileSystem.documentDirectory + 'os_photos/';

export async function persistPhoto(tempUri: string): Promise<string> {
  await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true }).catch(() => {
    // diretório já existe — ignora
  });
  const rawExt = tempUri.split('.').pop()?.split('?')[0] ?? 'jpg';
  const ext = rawExt.length <= 4 ? rawExt : 'jpg';
  const dest = `${PHOTO_DIR}photo_${Date.now()}.${ext}`;
  await FileSystem.copyAsync({ from: tempUri, to: dest });
  return dest;
}
