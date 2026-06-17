import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];

export class UploadError extends Error {}

// Validates client-side first so the person gets an instant, specific error
// instead of waiting for storage.rules to reject the upload. The rules
// enforce the same limits server-side - this is convenience, not security.
export async function uploadStudentFile(uid: string, file: File, label = 'File'): Promise<{ url: string; fileName: string }> {
  if (file.size > MAX_FILE_BYTES) {
    throw new UploadError(`${label}: "${file.name}" is larger than 8MB. Please upload a smaller file.`);
  }
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    throw new UploadError(`${label}: "${file.name}" isn't a supported type. Please upload a PDF or an image (PNG/JPG).`);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
  const path = `student-files/${uid}/${Date.now()}-${safeName}`;
  const fileRef = ref(storage, path);

  await uploadBytes(fileRef, file, { contentType: file.type });
  const url = await getDownloadURL(fileRef);
  return { url, fileName: file.name };
}
