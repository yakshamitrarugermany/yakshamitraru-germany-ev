import type { ImageLoaderProps } from "next/image";

const CLOUDINARY_UPLOAD_SEGMENT = "/image/upload/";

export function isCloudinaryDeliveryUrl(src: string): boolean {
  return (
    src.startsWith("https://res.cloudinary.com/") &&
    src.includes(CLOUDINARY_UPLOAD_SEGMENT)
  );
}

export function cloudinaryImageLoader({
  src,
  width,
}: ImageLoaderProps): string {
  if (!isCloudinaryDeliveryUrl(src)) {
    return src;
  }

  const markerIndex = src.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (markerIndex === -1) {
    return src;
  }

  const prefix = src.slice(0, markerIndex + CLOUDINARY_UPLOAD_SEGMENT.length);
  const rest = src.slice(markerIndex + CLOUDINARY_UPLOAD_SEGMENT.length);
  const safeWidth = Math.max(1, Math.round(width));

  return `${prefix}f_auto,q_auto,w_${safeWidth}/${rest}`;
}
