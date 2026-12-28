import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';

export type UploadFolder =
  | 'avatars'
  | 'adleaks'
  | 'adbazaar'
  | 'adbooks'
  | 'adtalent'
  | 'admeet'
  | 'adpro'
  | 'media'
  | 'chat'
  | 'general';

export interface UploadedFileResult {
  key: string;
  url: string;
  contentType: string;
  size: number;
}

function unwrap<T>(data: T | { success?: boolean; data?: T }): T {
  return data && typeof data === 'object' && 'data' in data && data.data !== undefined
    ? (data.data as T)
    : (data as T);
}

/**
 * Converts a local file URI (from ImagePicker / DocumentPicker) to a base64 data URL.
 */
async function uriToDataUrl(uri: string, fallbackMime = 'image/jpeg'): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  const response = await fetch(uri);
  const blob = await response.blob();
  const mime = blob.type || fallbackMime;
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      if (result.startsWith('data:')) resolve(result);
      else resolve(`data:${mime};base64,${result}`);
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads an image/PDF to MinIO S3 via the shared backend API.
 */
export async function uploadFileToS3(params: {
  uri: string;
  folder: UploadFolder;
  fileName?: string;
  contentType?: string;
}): Promise<UploadedFileResult> {
  const dataUrl = await uriToDataUrl(params.uri, params.contentType ?? 'image/jpeg');
  const { data } = await apiClient.post<
    UploadedFileResult | { success?: boolean; data?: UploadedFileResult }
  >(ENDPOINTS.platform.uploads, {
    dataUrl,
    folder: params.folder,
    fileName: params.fileName,
    contentType: params.contentType,
  });
  return unwrap(data);
}

/**
 * Permanently deletes a file from MinIO S3 via the shared backend API
 * (removes the actual object from `adstreet-bucket`, not just the DB URL).
 */
export async function deleteFileFromS3(urlOrKey: string): Promise<{ deleted: boolean; key: string | null }> {
  const { data } = await apiClient.delete<
    | { deleted: boolean; key: string | null }
    | { success?: boolean; data?: { deleted: boolean; key: string | null } }
  >(`${ENDPOINTS.platform.uploads}?key=${encodeURIComponent(urlOrKey)}&url=${encodeURIComponent(urlOrKey)}`);
  return unwrap(data);
}
