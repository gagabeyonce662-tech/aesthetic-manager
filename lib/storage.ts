import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { STORAGE_BUCKET } from "./constants";

export async function signStoragePath(
  supabase: SupabaseClient,
  objectPath: string | null,
  expiresIn = 60 * 60 * 24,
): Promise<string | null> {
  if (!objectPath) return null;
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(objectPath, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
