"use client";

import { useActionState, useMemo, useState } from "react";

import { createTemplateAction } from "@/app/actions/templates";

const exampleSchema = `[
  { "key": "mood", "type": "text", "label": "Mood" },
  { "key": "notes", "type": "textarea", "label": "Notes" },
  { "key": "palette", "type": "array", "label": "Colors (one per line)" }
]`;

type FormState = {
  success: boolean;
  message: string;
};

async function formAction(_: FormState, formData: FormData): Promise<FormState> {
  const name = (formData.get("name") as string)?.trim() ?? "";
  const schemaJson = (formData.get("schemaJson") as string)?.trim() ?? "[]";

  const res = await createTemplateAction({ name, schemaJson });
  if (!res.ok) {
    return { success: false, message: res.error };
  }

  return { success: true, message: "Template saved successfully!" };
}

export function CreateTemplateForm() {
  const [schemaInput, setSchemaInput] = useState(exampleSchema);
  const [state, action, isPending] = useActionState(formAction, {
    success: false,
    message: "",
  });
  const previewFields = useMemo(() => {
    try {
      const parsed = JSON.parse(schemaInput) as Array<Record<string, unknown>>;
      return parsed
        .filter((f) => typeof f.key === "string" && typeof f.label === "string")
        .map((f) => ({
          key: String(f.key),
          label: String(f.label),
          type: String(f.type ?? "text"),
        }));
    } catch {
      return [];
    }
  }, [schemaInput]);

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="tpl-name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="tpl-name"
          name="name"
          required
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="tpl-schema" className="text-sm font-medium">
          Schema (JSON)
        </label>
        <textarea
          id="tpl-schema"
          name="schemaJson"
          required
          rows={6}
          value={schemaInput}
          onChange={(e) => setSchemaInput(e.target.value)}
          className="max-h-60 rounded border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-zinc-600 dark:bg-zinc-900 sm:max-h-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-fit rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {isPending ? "Saving..." : "Save template"}
      </button>

      {state.message && (
        <p
          role="status"
          className={`text-sm ${
            state.success
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {state.message}
        </p>
      )}
      {previewFields.length > 0 && (
        <div className="rounded border border-zinc-200 p-2 text-xs dark:border-zinc-800">
          <p className="mb-1 font-medium">Template preview</p>
          <ul className="flex flex-col gap-1">
            {previewFields.map((f) => (
              <li key={f.key}>
                {f.label} ({f.type})
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
