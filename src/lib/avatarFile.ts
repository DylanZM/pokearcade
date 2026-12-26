import {
  AVATAR_FILE_HINT,
  AVATAR_FILE_TYPES,
  AVATAR_INVALID_HINT,
  AVATAR_MAX_FILE_BYTES,
  validateAvatarDataUrl,
} from './avatar';

export type AvatarFileResult = { ok: true; dataUrl: string } | { ok: false; message: string };

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image'));
    };
    image.src = url;
  });
}

/** Crops an uploaded image to a centered square and resizes it for the profile. */
export async function createAvatarDataUrl(file: File): Promise<AvatarFileResult> {
  if (!AVATAR_FILE_TYPES.includes(file.type as (typeof AVATAR_FILE_TYPES)[number])) {
    return { ok: false, message: AVATAR_INVALID_HINT };
  }
  if (file.size === 0) {
    return { ok: false, message: 'That image file is empty. Pick another one.' };
  }
  if (file.size > AVATAR_MAX_FILE_BYTES) {
    return { ok: false, message: `That image is too large. ${AVATAR_FILE_HINT}` };
  }

  let image: HTMLImageElement;
  try {
    image = await loadImage(file);
  } catch {
    return { ok: false, message: 'Could not read that image. Try another file.' };
  }

  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) {
    return { ok: false, message: 'Could not read that image. Try another file.' };
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) {
    return { ok: false, message: 'Could not prepare that image. Try another file.' };
  }

  const crop = Math.min(width, height);
  const offsetX = (width - crop) / 2;
  const offsetY = (height - crop) / 2;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, offsetX, offsetY, crop, crop, 0, 0, size, size);

  let dataUrl = canvas.toDataURL('image/webp', 0.84);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/png');
  }

  const valid = validateAvatarDataUrl(dataUrl);
  if (!valid) {
    return { ok: false, message: 'Could not prepare that image. Try another file.' };
  }

  return { ok: true, dataUrl: valid };
}
