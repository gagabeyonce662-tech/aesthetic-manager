"use client";

import { useState } from "react";

import { deleteTemplateAction, updateTemplateAction } from "@/app/actions/templates";
import type { TemplateRow } from "@/lib/types";

type Props = {
  template: TemplateRow;
};

export function TemplateListManager({ template }: Props) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(template.name);
  const [schemaJson, setSchemaJson] = useState(JSON.stringify(template.schema, null, 2));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <li className="rounded border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800">
      {!editing ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{template.name}</span>
          <span className="text-zinc-400">{new Date(template.created_at).toLocaleDateString()}</span>
          <button
            type="button"
            className="ml-auto rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
          <button
            type="button"
            className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
            onClick={async () => {
              if (!window.confirm("Delete this template?")) return;
              setPending(true);
              const res = await deleteTemplateAction(template.id);
              setPending(false);
              setMessage(res.ok ? "Deleted" : res.error);
            }}
            disabled={pending}
          >
            Delete
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
          />
          <textarea
            value={schemaJson}
            onChange={(e) => setSchemaJson(e.target.value)}
            rows={6}
            className="max-h-60 rounded border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-zinc-600 dark:bg-zinc-900"
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              onClick={async () => {
                setPending(true);
                const res = await updateTemplateAction({
                  id: template.id,
                  name,
                  schemaJson,
                });
                setPending(false);
                if (res.ok) setEditing(false);
                setMessage(res.ok ? "Saved" : res.error);
              }}
              disabled={pending}
            >
              Save
            </button>
            <button
              type="button"
              className="rounded border border-zinc-300 px-3 py-1.5 text-xs dark:border-zinc-700"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {message && <p className="mt-1 text-xs text-zinc-500">{message}</p>}
    </li>
  );
}
