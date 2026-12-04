"use client";

import {
  cloudinaryImageLoader,
  isCloudinaryDeliveryUrl,
} from "@/lib/cloudinary-loader";
import Image, { type ImageProps } from "next/image";

export function CloudinaryImage({ src, alt, loader, ...props }: ImageProps) {
  const resolvedLoader =
    loader ??
    (typeof src === "string" && isCloudinaryDeliveryUrl(src)
      ? cloudinaryImageLoader
      : undefined);

  return <Image src={src} alt={alt} loader={resolvedLoader} {...props} />;
}
