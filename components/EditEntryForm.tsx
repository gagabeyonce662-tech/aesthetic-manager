"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { updateEntryAction } from "@/app/actions/entries";
import { parseFieldsFromSchema } from "@/lib/schema";
import type { EntryDetail } from "@/app/actions/entries";

import { DynamicForm } from "./DynamicForm";
import type { LinkDraft } from "./LinkPicker";
import { LinkPicker } from "./LinkPicker";
import { TagSelector } from "./TagSelector";

type Props = {
  detail: EntryDetail;
};

export function EditEntryForm({ detail }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(detail.entry.title);
  const [data, setData] = useState<Record<string, unknown>>(detail.entry.data ?? {});
  const [tags, setTags] = useState(detail.tag_names);
  const [links, setLinks] = useState<LinkDraft[]>(
    detail.outgoing_links.map((l) => ({
      toEntryId: l.to_entry_id,
      type: l.type,
      title: l.to_title ?? l.to_entry_id,
    })),
  );
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fields = useMemo(
    () => (detail.template ? parseFieldsFromSchema(detail.template.schema) : []),
    [detail.template],
  );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setError(null);
        const fd = new FormData();
        fd.set("title", title.trim());
        fd.set("data", JSON.stringify(data));
        fd.set("tags", JSON.stringify(tags));
        fd.set("links", JSON.stringify(links.map((l) => ({ toEntryId: l.toEntryId, type: l.type }))));
        if (file) fd.set("image", file);
        const res = await updateEntryAction(detail.entry.id, fd);
        setPending(false);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        router.push(`/entry/${detail.entry.id}`);
        router.refresh();
      }}
      className="flex max-w-xl flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="edit-title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="edit-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="edit-image" className="text-sm font-medium">
          Replace image (optional)
        </label>
        <input
          id="edit-image"
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm"
        />
      </div>

      <DynamicForm fields={fields} initialData={detail.entry.data} onChange={setData} />
      <TagSelector tags={tags} onChange={setTags} />
      <LinkPicker excludeEntryId={detail.entry.id} links={links} onChange={setLinks} />

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
