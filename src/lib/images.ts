import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { api, API_ORIGIN } from './api';

/**
 * Photos the server stores are referenced by a relative path (`/api/images/<id>`) so they survive a change of
 * server address; anything else is an external link. Returns something an <Image> can load.
 */
export function imageUri(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  return url.startsWith('/') ? `${API_ORIGIN}${url}` : url;
}

export type PhotoSource = 'camera' | 'library';

export class PermissionDeniedError extends Error {
  constructor(source: PhotoSource) {
    super(source === 'camera'
      ? 'Cravings needs camera access to take a photo. You can allow it in your phone’s settings.'
      : 'Cravings needs access to your photos. You can allow it in your phone’s settings.');
    this.name = 'PermissionDeniedError';
  }
}

/**
 * Lets the user take or choose a photo, then shrinks it to at most `maxSize` px on the long side as a JPEG
 * (typically 100–250 KB). Returns the local file, or null if they cancelled.
 */
export async function pickPhoto(source: PhotoSource, opts: { aspect?: [number, number]; maxSize?: number; crop?: boolean } = {}): Promise<string | null> {
  const maxSize = opts.maxSize ?? 1280;
  const permission = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new PermissionDeniedError(source);

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: opts.crop ?? true, aspect: opts.aspect, quality: 1 };
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;

  const { uri, width, height } = result.assets[0];
  // Decode big camera photos at reduced size straight away, so we never hold a 12-megapixel bitmap in memory.
  const context = ImageManipulator.manipulate(uri, { maxWidth: maxSize * 2, maxHeight: maxSize * 2 });
  if (Math.max(width, height) > maxSize) {
    context.resize(width >= height ? { width: maxSize, height: null } : { width: null, height: maxSize });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Uploads a local JPEG and returns the path to store on the profile, group, plan or message. */
export async function uploadPhoto(localUri: string): Promise<string> {
  const form = new FormData();
  // React Native's FormData takes a { uri, name, type } descriptor for files.
  form.append('file', { uri: localUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  const res = await api.upload<{ id: string; url: string }>('/images', form);
  return res.url;
}
