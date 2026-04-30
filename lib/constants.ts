export const STORAGE_BUCKET = "entries";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function getStorageUserSegment(): string {
  return process.env.STORAGE_USER_SEGMENT?.trim() || "anonymous";
}
