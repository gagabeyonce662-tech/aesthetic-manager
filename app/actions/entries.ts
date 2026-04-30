"use server";

import { revalidatePath } from "next/cache";

import { getStorageUserSegment, MAX_IMAGE_BYTES, STORAGE_BUCKET } from "@/lib/constants";
import { parseFieldsFromSchema } from "@/lib/schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { signStoragePath } from "@/lib/storage";
import type {
  EntryLinkRow,
  EntryListItem,
  EntryRow,
  IncomingEntryLinkRow,
  TemplateRow,
} from "@/lib/types";

function extFromFile(file: File): string {
  const n = file.name?.toLowerCase() ?? "";
  if (n.endsWith(".webp")) return "webp";
  if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "jpg";
  if (n.endsWith(".gif")) return "gif";
  if (n.endsWith(".png")) return "png";
  const t = file.type;
  if (t === "image/webp") return "webp";
  if (t === "image/jpeg") return "jpg";
  if (t === "image/gif") return "gif";
  return "png";
}

function normalizeTag(input: string): string {
  return input.trim().toLowerCase();
}

const searchRateWindowMs = 1000;
const searchRateMax = 25;
const searchWindowByKey = new Map<string, number[]>();

export type ListEntriesInput = {
  page?: number;
  pageSize?: number;
  query?: string;
  tag?: string;
};

export type ListEntriesOutput = {
  items: EntryListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export async function listEntriesAction(input?: ListEntriesInput): Promise<ListEntriesOutput> {
  const page = Math.max(1, input?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, input?.pageSize ?? 18));
  const query = (input?.query ?? "").trim();
  const tag = normalizeTag(input?.tag ?? "");
  const supabase = createAdminClient();
  let idsByTag: string[] | null = null;
  if (tag) {
    const { data: tagRows } = await supabase
      .from("entry_tags")
      .select("entry_id, tags(name)")
      .eq("tags.name", tag);
    idsByTag = [...new Set((tagRows ?? []).map((r) => r.entry_id as string))];
    if (!idsByTag.length) {
      return { items: [], total: 0, page, pageSize };
    }
  }

  let base = supabase
    .from("entries")
    .select("id, title, image_url, template_id, data, created_at", { count: "exact" })
    .order("created_at", { ascending: false });
  if (query) base = base.ilike("title", `%${query}%`);
  if (idsByTag) base = base.in("id", idsByTag);

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: entries, error, count } = await base.range(from, to);
  if (error) throw new Error(error.message);
  const rows = (entries ?? []) as EntryRow[];
  if (rows.length === 0) return { items: [], total: count ?? 0, page, pageSize };

  const ids = rows.map((e) => e.id);
  const { data: etRows } = await supabase
    .from("entry_tags")
    .select("entry_id, tags(name)")
    .in("entry_id", ids);

  const tagMap = new Map<string, string[]>();
  for (const row of etRows ?? []) {
    const eid = row.entry_id as string;
    const tag = row.tags as { name?: string } | null;
    const name = tag?.name;
    if (!name) continue;
    const list = tagMap.get(eid) ?? [];
    list.push(name);
    tagMap.set(eid, list);
  }

  const items: EntryListItem[] = [];
  for (const e of rows) {
    const signed_image_url = await signStoragePath(supabase, e.image_url);
    items.push({
      ...e,
      tag_names: tagMap.get(e.id) ?? [],
      signed_image_url,
    });
  }
  return {
    items,
    total: count ?? items.length,
    page,
    pageSize,
  };
}

export type EntryDetail = {
  entry: EntryRow;
  template: Pick<TemplateRow, "id" | "name" | "schema"> | null;
  tag_names: string[];
  outgoing_links: EntryLinkRow[];
  incoming_links: IncomingEntryLinkRow[];
  signed_image_url: string | null;
};

export async function getEntryByIdAction(id: string): Promise<EntryDetail | null> {
  const supabase = createAdminClient();
  const { data: entry, error } = await supabase
    .from("entries")
    .select("id, title, image_url, template_id, data, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !entry) return null;

  const e = entry as EntryRow;

  let template: Pick<TemplateRow, "id" | "name" | "schema"> | null = null;
  if (e.template_id) {
    const { data: t } = await supabase
      .from("templates")
      .select("id, name, schema")
      .eq("id", e.template_id)
      .maybeSingle();
    if (t) template = t as Pick<TemplateRow, "id" | "name" | "schema">;
  }

  const { data: etRows } = await supabase
    .from("entry_tags")
    .select("tags(name)")
    .eq("entry_id", id);
  const tag_names = (etRows ?? [])
    .map((r) => (r.tags as { name?: string } | null)?.name)
    .filter((n): n is string => Boolean(n));

  const { data: linkRows } = await supabase
    .from("links")
    .select("id, to_entry_id, type")
    .eq("from_entry_id", id);

  const linksRaw = (linkRows ?? []) as Pick<
    EntryLinkRow,
    "id" | "to_entry_id" | "type"
  >[];
  const toIds = [...new Set(linksRaw.map((l) => l.to_entry_id))];
  const titleById = new Map<string, string>();
  if (toIds.length) {
    const { data: titles } = await supabase
      .from("entries")
      .select("id, title")
      .in("id", toIds);
    for (const t of titles ?? []) {
      titleById.set(t.id as string, t.title as string);
    }
  }
  const outgoing_links: EntryLinkRow[] = linksRaw.map((l) => ({
    ...l,
    to_title: titleById.get(l.to_entry_id),
  }));

  const { data: incomingRows } = await supabase
    .from("links")
    .select("id, from_entry_id, type")
    .eq("to_entry_id", id);
  const incomingRaw = (incomingRows ?? []) as Pick<
    IncomingEntryLinkRow,
    "id" | "from_entry_id" | "type"
  >[];
  const fromIds = [...new Set(incomingRaw.map((l) => l.from_entry_id))];
  const fromTitleById = new Map<string, string>();
  if (fromIds.length) {
    const { data: titles } = await supabase
      .from("entries")
      .select("id, title")
      .in("id", fromIds);
    for (const t of titles ?? []) {
      fromTitleById.set(t.id as string, t.title as string);
    }
  }
  const incoming_links: IncomingEntryLinkRow[] = incomingRaw.map((l) => ({
    ...l,
    from_title: fromTitleById.get(l.from_entry_id),
  }));

  const signed_image_url = await signStoragePath(supabase, e.image_url);

  return {
    entry: e,
    template,
    tag_names,
    outgoing_links,
    incoming_links,
    signed_image_url,
  };
}

export async function searchEntriesAction(
  query: string,
  excludeId?: string,
): Promise<{ id: string; title: string }[]> {
  const q = query.trim();
  if (q.length < 1) return [];
  const key = (excludeId ?? "global").trim() || "global";
  const now = Date.now();
  const prev = searchWindowByKey.get(key) ?? [];
  const recent = prev.filter((t) => now - t < searchRateWindowMs);
  if (recent.length >= searchRateMax) {
    return [];
  }
  recent.push(now);
  searchWindowByKey.set(key, recent);
  const supabase = createAdminClient();
  let qb = supabase
    .from("entries")
    .select("id, title")
    .ilike("title", `%${q}%`)
    .limit(20);
  if (excludeId) qb = qb.neq("id", excludeId);
  const { data, error } = await qb;
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; title: string }[];
}

export async function suggestTagsAction(query: string): Promise<string[]> {
  const q = normalizeTag(query);
  if (q.length < 1) return [];
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("tags")
    .select("name")
    .ilike("name", `%${q}%`)
    .order("name", { ascending: true })
    .limit(8);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.name as string);
}

export async function listRecentTagsAction(): Promise<string[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("entry_tags")
    .select("tags(name)")
    .limit(50);
  if (error) throw new Error(error.message);
  const dedup = new Set<string>();
  for (const row of data ?? []) {
    const name = (row.tags as { name?: string } | null)?.name;
    if (name) dedup.add(name);
  }
  return [...dedup].slice(0, 12);
}

export async function createEntryAction(formData: FormData): Promise<
  | { ok: true; id: string }
  | { ok: false; error: string }
> {
  const title = (formData.get("title") as string)?.trim();
  const templateId = (formData.get("templateId") as string)?.trim();
  const dataRaw = formData.get("data") as string | null;
  const tagsRaw = formData.get("tags") as string | null;
  const linksRaw = formData.get("links") as string | null;
  const image = formData.get("image") as File | null;

  if (!title) return { ok: false, error: "Title is required" };
  if (!templateId) return { ok: false, error: "Template is required" };
  if (!image || image.size === 0) return { ok: false, error: "Image is required" };
  if (image.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Image must be 10MB or smaller" };
  }

  let data: Record<string, unknown> = {};
  try {
    if (dataRaw) data = JSON.parse(dataRaw) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "Invalid data JSON" };
  }

  let tagNames: string[] = [];
  try {
    if (tagsRaw) tagNames = JSON.parse(tagsRaw) as string[];
  } catch {
    return { ok: false, error: "Invalid tags JSON" };
  }
  tagNames = [...new Set(tagNames.map(normalizeTag).filter(Boolean))];

  let linkPayload: { toEntryId: string; type: string }[] = [];
  try {
    if (linksRaw) linkPayload = JSON.parse(linksRaw) as typeof linkPayload;
  } catch {
    return { ok: false, error: "Invalid links JSON" };
  }

  const supabase = createAdminClient();

  const { data: template, error: tErr } = await supabase
    .from("templates")
    .select("id, schema")
    .eq("id", templateId)
    .maybeSingle();
  if (tErr || !template) return { ok: false, error: "Template not found" };

  const fields = parseFieldsFromSchema(template.schema as unknown);
  for (const f of fields) {
    if (f.type === "array" && data[f.key] !== undefined && !Array.isArray(data[f.key])) {
      return { ok: false, error: `Field "${f.key}" must be an array` };
    }
  }

  const { data: inserted, error: insErr } = await supabase
    .from("entries")
    .insert({
      title,
      template_id: templateId,
      data,
      image_url: null,
    })
    .select("id")
    .single();
  if (insErr || !inserted?.id) {
    return { ok: false, error: insErr?.message ?? "Insert failed" };
  }
  const entryId = inserted.id as string;
  const segment = getStorageUserSegment();

  if (image && image.size > 0) {
    const ext = extFromFile(image);
    const objectPath = `${segment}/${entryId}.${ext}`;
    const buf = Buffer.from(await image.arrayBuffer());
    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, buf, {
        contentType: image.type || `image/${ext === "jpg" ? "jpeg" : ext}`,
        upsert: true,
      });
    if (upErr) {
      await supabase.from("entries").delete().eq("id", entryId);
      return { ok: false, error: `Image upload failed: ${upErr.message}` };
    }
    const { error: updErr } = await supabase
      .from("entries")
      .update({ image_url: objectPath })
      .eq("id", entryId);
    if (updErr) {
      return { ok: false, error: updErr.message };
    }
  }

  for (const name of tagNames) {
    const { data: tagRow, error: tagErr } = await supabase
      .from("tags")
      .upsert({ name }, { onConflict: "name" })
      .select("id")
      .single();
    if (tagErr || !tagRow?.id) continue;
    await supabase.from("entry_tags").upsert(
      { entry_id: entryId, tag_id: tagRow.id },
      { onConflict: "entry_id,tag_id", ignoreDuplicates: true },
    );
  }

  for (const l of linkPayload) {
    if (!l.toEntryId || !l.type?.trim()) continue;
    if (l.toEntryId === entryId) continue;
    await supabase.from("links").insert({
      from_entry_id: entryId,
      to_entry_id: l.toEntryId,
      type: l.type.trim(),
    });
  }

  revalidatePath("/");
  revalidatePath("/create");
  revalidatePath(`/entry/${entryId}`);
  return { ok: true, id: entryId };
}

export async function updateEntryAction(
  entryId: string,
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const title = (formData.get("title") as string)?.trim();
  const dataRaw = formData.get("data") as string | null;
  const tagsRaw = formData.get("tags") as string | null;
  const linksRaw = formData.get("links") as string | null;
  const image = formData.get("image") as File | null;

  if (!title) return { ok: false, error: "Title is required" };
  let data: Record<string, unknown> = {};
  try {
    if (dataRaw) data = JSON.parse(dataRaw) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "Invalid data JSON" };
  }
  let tagNames: string[] = [];
  try {
    if (tagsRaw) tagNames = JSON.parse(tagsRaw) as string[];
  } catch {
    return { ok: false, error: "Invalid tags JSON" };
  }
  tagNames = [...new Set(tagNames.map(normalizeTag).filter(Boolean))];
  let linkPayload: { toEntryId: string; type: string }[] = [];
  try {
    if (linksRaw) linkPayload = JSON.parse(linksRaw) as typeof linkPayload;
  } catch {
    return { ok: false, error: "Invalid links JSON" };
  }
  if (image && image.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Image must be 10MB or smaller" };
  }

  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("entries")
    .select("id")
    .eq("id", entryId)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Entry not found" };

  const { error: updErr } = await supabase
    .from("entries")
    .update({ title, data })
    .eq("id", entryId);
  if (updErr) return { ok: false, error: updErr.message };

  if (image && image.size > 0) {
    const ext = extFromFile(image);
    const segment = getStorageUserSegment();
    const objectPath = `${segment}/${entryId}.${ext}`;
    const buf = Buffer.from(await image.arrayBuffer());
    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, buf, {
        contentType: image.type || `image/${ext === "jpg" ? "jpeg" : ext}`,
        upsert: true,
      });
    if (upErr) return { ok: false, error: `Image upload failed: ${upErr.message}` };
    const { error: imageErr } = await supabase
      .from("entries")
      .update({ image_url: objectPath })
      .eq("id", entryId);
    if (imageErr) return { ok: false, error: imageErr.message };
  }

  await supabase.from("entry_tags").delete().eq("entry_id", entryId);
  for (const name of tagNames) {
    const { data: tagRow } = await supabase
      .from("tags")
      .upsert({ name }, { onConflict: "name" })
      .select("id")
      .single();
    if (!tagRow?.id) continue;
    await supabase.from("entry_tags").upsert(
      { entry_id: entryId, tag_id: tagRow.id },
      { onConflict: "entry_id,tag_id", ignoreDuplicates: true },
    );
  }

  await supabase.from("links").delete().eq("from_entry_id", entryId);
  for (const l of linkPayload) {
    if (!l.toEntryId || !l.type?.trim() || l.toEntryId === entryId) continue;
    await supabase.from("links").insert({
      from_entry_id: entryId,
      to_entry_id: l.toEntryId,
      type: l.type.trim(),
    });
  }

  revalidatePath("/");
  revalidatePath(`/entry/${entryId}`);
  revalidatePath(`/entry/${entryId}/edit`);
  return { ok: true };
}

export async function deleteEntryAction(
  entryId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("entries").delete().eq("id", entryId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  revalidatePath("/create");
  return { ok: true };
}

export async function duplicateEntryAction(
  entryId: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const supabase = createAdminClient();
  const { data: existing, error } = await supabase
    .from("entries")
    .select("title, image_url, template_id, data")
    .eq("id", entryId)
    .maybeSingle();
  if (error || !existing) return { ok: false, error: "Entry not found" };

  const { data: inserted, error: insErr } = await supabase
    .from("entries")
    .insert({
      title: `${existing.title} (copy)`,
      image_url: existing.image_url,
      template_id: existing.template_id,
      data: existing.data,
    })
    .select("id")
    .single();
  if (insErr || !inserted?.id) return { ok: false, error: insErr?.message ?? "Duplicate failed" };

  const newId = inserted.id as string;
  const { data: tagRows } = await supabase.from("entry_tags").select("tag_id").eq("entry_id", entryId);
  for (const row of tagRows ?? []) {
    await supabase.from("entry_tags").upsert(
      { entry_id: newId, tag_id: row.tag_id as string },
      { onConflict: "entry_id,tag_id", ignoreDuplicates: true },
    );
  }
  const { data: links } = await supabase
    .from("links")
    .select("to_entry_id, type")
    .eq("from_entry_id", entryId);
  for (const l of links ?? []) {
    await supabase.from("links").insert({
      from_entry_id: newId,
      to_entry_id: l.to_entry_id,
      type: l.type,
    });
  }
  revalidatePath("/");
  revalidatePath(`/entry/${newId}`);
  return { ok: true, id: newId };
}

export async function bulkDeleteEntriesAction(
  ids: string[],
): Promise<{ ok: true; deleted: number } | { ok: false; error: string }> {
  const entryIds = ids.filter(Boolean);
  if (entryIds.length === 0) return { ok: true, deleted: 0 };
  const supabase = createAdminClient();
  const { error, count } = await supabase
    .from("entries")
    .delete({ count: "exact" })
    .in("id", entryIds);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/");
  return { ok: true, deleted: count ?? 0 };
}
