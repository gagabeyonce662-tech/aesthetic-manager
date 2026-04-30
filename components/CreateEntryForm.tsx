"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { createEntryAction, listRecentTagsAction } from "@/app/actions/entries";
import { MAX_IMAGE_BYTES } from "@/lib/constants";
import { parseFieldsFromSchema } from "@/lib/schema";
import type { TemplateRow } from "@/lib/types";

import { DynamicForm } from "./DynamicForm";
import type { LinkDraft } from "./LinkPicker";
import { LinkPicker } from "./LinkPicker";
import { TagSelector } from "./TagSelector";

type Props = { templates: TemplateRow[] };
const TITLE_MAX_LENGTH = 120;

function fileError(file: File | null): string | null {
  if (!file) return "Choose an image";
  if (!file.type.startsWith("image/")) return "Only image files are allowed";
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 10MB or smaller";
  return null;
}

export function CreateEntryForm({ templates }: Props) {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [templateId, setTemplateId] = useState(
    templates[0]?.id ?? "",
  );
  const [data, setData] = useState<Record<string, unknown>>({});
  const [tags, setTags] = useState<string[]>([]);
  const [links, setLinks] = useState<LinkDraft[]>([]);
  const [recentTags, setRecentTags] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId),
    [templateId, templates],
  );
  const titleValidation =
    title.length > TITLE_MAX_LENGTH
      ? `Title must be ${TITLE_MAX_LENGTH} characters or fewer`
      : title.trim().length === 0
        ? "Title is required"
        : null;
  const imageValidation = fileError(file);

  const fields = useMemo(() => {
    if (!selectedTemplate) return [];
    return parseFieldsFromSchema(selectedTemplate.schema);
  }, [selectedTemplate]);

  const onDataChange = useCallback((next: Record<string, unknown>) => {
    setData(next);
  }, []);

  const applyFile = useCallback((nextFile: File | null) => {
    setFile(nextFile);
    setError(null);
  }, []);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    void listRecentTagsAction().then((rows) => setRecentTags(rows));
  }, []);

  const isDirty =
    title.trim().length > 0 ||
    templateId !== (templates[0]?.id ?? "") ||
    Object.values(data).some((v) =>
      Array.isArray(v) ? v.length > 0 : String(v ?? "").trim().length > 0,
    ) ||
    tags.length > 0 ||
    links.length > 0 ||
    Boolean(file);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty || pending) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, pending]);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (pending) return;
      const items = event.clipboardData?.items ?? [];
      for (const item of items) {
        if (!item.type.startsWith("image/")) continue;
        const pasted = item.getAsFile();
        if (!pasted) continue;
        applyFile(pasted);
        event.preventDefault();
        return;
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [applyFile, pending]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!title.trim()) {
        setError("Title is required");
        return;
      }
      if (!templateId) {
        setError("Pick a template");
        return;
      }
      if (title.length > TITLE_MAX_LENGTH) {
        setError(`Title must be ${TITLE_MAX_LENGTH} characters or fewer`);
        return;
      }
      if (imageValidation) {
        setError(imageValidation);
        return;
      }
      setPending(true);
      try {
        const fd = new FormData();
        fd.set("title", title.trim());
        fd.set("templateId", templateId);
        fd.set("data", JSON.stringify(data));
        fd.set("tags", JSON.stringify(tags));
        fd.set(
          "links",
          JSON.stringify(
            links.map((l) => ({ toEntryId: l.toEntryId, type: l.type })),
          ),
        );
        if (file) fd.set("image", file);
        const res = await createEntryAction(fd);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        router.push(`/entry/${res.id}`);
        router.refresh();
      } finally {
        setPending(false);
      }
    },
    [data, file, imageValidation, links, router, tags, templateId, title],
  );

  const dropImage = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingImage(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    applyFile(dropped);
  };

  if (templates.length === 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        No templates yet.{" "}
        <a href="/templates" className="underline">
          Create a template
        </a>{" "}
        first.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-5 sm:gap-6"
    >
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium" htmlFor="entry-title">
          Title
        </label>
        <input
          id="entry-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {title.length}/{TITLE_MAX_LENGTH}
        </p>
        {titleValidation && (
          <p className="text-xs text-red-600 dark:text-red-400">{titleValidation}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium" htmlFor="entry-image">
          Image
        </label>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggingImage(true);
          }}
          onDragLeave={() => setIsDraggingImage(false)}
          onDrop={dropImage}
          className={`rounded border border-dashed p-3 text-sm transition ${
            isDraggingImage
              ? "border-zinc-500 bg-zinc-100 dark:border-zinc-400 dark:bg-zinc-900"
              : "border-zinc-300 dark:border-zinc-700"
          }`}
        >
          <p className="text-zinc-700 dark:text-zinc-300">
            Drag and drop an image, paste with Ctrl+V, or choose a file.
          </p>
          <input
            ref={imageInputRef}
            id="entry-image"
            type="file"
            accept="image/*"
            required
            onChange={(e) => applyFile(e.target.files?.[0] ?? null)}
            className="mt-2 text-sm"
          />
        </div>
        {previewUrl && (
          <div className="overflow-hidden rounded border border-zinc-200 dark:border-zinc-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Preview" className="max-h-64 w-full object-contain" />
          </div>
        )}
        {file && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {(file.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}
        {imageValidation && (
          <p className="text-xs text-red-600 dark:text-red-400">{imageValidation}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium" htmlFor="entry-template">
          Template
        </label>
        <select
          id="entry-template"
          required
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        >
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Fields</span>
        <DynamicForm
          key={templateId}
          fields={fields}
          onChange={onDataChange}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Tags</span>
        <TagSelector tags={tags} onChange={setTags} />
        {recentTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {recentTags
              .filter((t) => !tags.some((tag) => tag.toLowerCase() === t.toLowerCase()))
              .map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags((prev) => [...prev, tag])}
                  className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs dark:border-zinc-700"
                >
                  {tag}
                </button>
              ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Links to other entries</span>
        <LinkPicker links={links} onChange={setLinks} />
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      {isDirty && !pending && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          You have unsaved changes.
        </p>
      )}

      <button
        type="submit"
        disabled={pending || Boolean(titleValidation) || Boolean(imageValidation)}
        className="w-fit rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Saving…" : "Create entry"}
      </button>
    </form>
  );
}
