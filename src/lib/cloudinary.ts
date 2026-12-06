import "server-only";

import {
  CLOUDINARY_ALLOWED_FORMATS,
  CLOUDINARY_ARTISTS_FOLDER,
  CLOUDINARY_ARTISTS_PREFIX,
  CLOUDINARY_EVENTS_FOLDER,
  CLOUDINARY_EVENTS_PREFIX,
  getCloudinaryFolderForScope,
  getCloudinaryPrefixForScope,
  isValidCloudinaryImageUrl,
  isValidCloudinaryPublicId,
  type CloudinaryUploadScope,
} from "@/lib/cloudinary-utils";
import { logDbError } from "@/lib/db-error";
import { v2 as cloudinary } from "cloudinary";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface SignedCloudinaryUploadParams {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: typeof CLOUDINARY_EVENTS_FOLDER | typeof CLOUDINARY_ARTISTS_FOLDER;
  allowed_formats: typeof CLOUDINARY_ALLOWED_FORMATS;
}

export function getCloudinaryCloudName(): string | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  return cloudName || null;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary environment variables are not configured.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
}

export function signCloudinaryUploadParams(
  scope: CloudinaryUploadScope = "events",
): SignedCloudinaryUploadParams {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = getCloudinaryFolderForScope(scope);

  const paramsToSign = {
    allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    apiKey,
    cloudName,
    folder,
    allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
  };
}

export function validateServerCloudinaryAsset(
  url: string,
  publicId: string,
  scope: CloudinaryUploadScope = "events",
): boolean {
  const cloudName = getCloudinaryCloudName();
  if (!cloudName) return false;
  const prefix = getCloudinaryPrefixForScope(scope);
  return (
    isValidCloudinaryPublicId(publicId, prefix) &&
    isValidCloudinaryImageUrl(url, cloudName, publicId)
  );
}

export async function deleteCloudinaryAsset(
  publicId: string,
): Promise<boolean> {
  const trimmed = publicId.trim();
  const isAllowed =
    isValidCloudinaryPublicId(trimmed, CLOUDINARY_EVENTS_PREFIX) ||
    isValidCloudinaryPublicId(trimmed, CLOUDINARY_ARTISTS_PREFIX);

  if (!isAllowed) {
    logDbError(
      "cloudinary/delete",
      "Skipped deletion because public_id is outside the allowed folder prefix.",
    );
    return false;
  }

  try {
    getCloudinaryConfig();
    const response = (await cloudinary.uploader.destroy(trimmed, {
      resource_type: "image",
      invalidate: true,
    })) as { result?: string };

    if (response?.result === "ok" || response?.result === "not found") {
      return true;
    }

    logDbError(
      "cloudinary/delete",
      `Cloudinary asset deletion returned unexpected result (${response?.result ?? "unknown"}).`,
    );
    return false;
  } catch (err) {
    logDbError(
      "cloudinary/delete",
      "Failed to delete Cloudinary asset.",
      err,
    );
    return false;
  }
}

export async function deleteCloudinaryAssets(
  publicIds: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const uniqueIds = Array.from(
    new Set(
      publicIds
        .map((id) => id?.trim() ?? "")
        .filter((id) => id.length > 0),
    ),
  );

  if (uniqueIds.length === 0) return;

  await Promise.allSettled(uniqueIds.map((id) => deleteCloudinaryAsset(id)));
}
