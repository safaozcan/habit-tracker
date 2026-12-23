import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Yıllarca tutulan kayıt bile bunun çok altında kalır; yanlış seçilen video belleğe alınmasın. */
const MAX_BYTES = 20 * 1024 * 1024;

/** Dosyayı yazar ve telefonun paylaşma penceresini açar. Vazgeçmek hata değildir. */
export async function shareBackupFile(name: string, text: string, title: string): Promise<void> {
  const file = new File(Paths.cache, name);
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: title });
}

/**
 * Kullanıcının seçtiği dosyanın içeriği; vazgeçerse null.
 * Tür süzgeci yoktur: bazı uygulamalar .json dosyasını başka türle saklar ve dosya seçilemez olurdu.
 */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  return picked.result.size > MAX_BYTES ? '' : picked.result.text();
}
