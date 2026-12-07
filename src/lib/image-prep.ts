/**
 * Prepares a photo on the device before upload:
 * - re-draws it onto a canvas, which drops EXIF data (phone photos often carry GPS coordinates),
 * - applies the camera's rotation, then shrinks the longest side to `maxSide`,
 * - encodes as JPEG, keeping uploads small on mobile data.
 */
export type PreparedImage = { blob: Blob; width: number; height: number };

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export class ImagePrepError extends Error {}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Some browsers can't decode certain formats this way (e.g. HEIC outside Safari); try <img>.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new ImagePrepError("We couldn't read that photo. Try a JPG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareImage(file: File, maxSide = 1600, quality = 0.85): Promise<PreparedImage> {
  if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) throw new ImagePrepError("That isn't a photo.");
  if (file.size > MAX_INPUT_BYTES) throw new ImagePrepError("That photo is too big (max 25 MB).");

  const source = await decode(file);
  const sw = "naturalWidth" in source ? source.naturalWidth : source.width;
  const sh = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!sw || !sh) throw new ImagePrepError("We couldn't read that photo. Try another one.");

  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const width = Math.round(sw * scale);
  const height = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImagePrepError("Your browser couldn't process that photo.");
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  if ("close" in source) source.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new ImagePrepError("Your browser couldn't process that photo.");
  return { blob, width, height };
}
