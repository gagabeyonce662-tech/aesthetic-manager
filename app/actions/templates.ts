"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import type { TemplateRow } from "@/lib/types";

export async function listTemplatesAction(): Promise<TemplateRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("templates")
    .select("id, name, schema, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as TemplateRow[];
}

export async function createTemplateAction(input: {
  name: string;
  schemaJson: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required" };
  let schema: unknown;
  try {
    schema = JSON.parse(input.schemaJson) as unknown;
  } catch {
    return { ok: false, error: "Invalid JSON for schema" };
  }
  const supabase = createAdminClient();
  const { error } = await supabase.from("templates").insert({
    name,
    schema: schema as object,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/templates");
  revalidatePath("/create");
  return { ok: true };
}

export async function updateTemplateAction(input: {
  id: string;
  name: string;
  schemaJson: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = input.id.trim();
  const name = input.name.trim();
  if (!id) return { ok: false, error: "Template id is required" };
  if (!name) return { ok: false, error: "Name is required" };
  let schema: unknown;
  try {
    schema = JSON.parse(input.schemaJson) as unknown;
  } catch {
    return { ok: false, error: "Invalid JSON for schema" };
  }
  const supabase = createAdminClient();
  const { error } = await supabase.from("templates").update({ name, schema }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/templates");
  revalidatePath("/create");
  return { ok: true };
}

export async function deleteTemplateAction(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("templates").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/templates");
  revalidatePath("/create");
  return { ok: true };
}
