"use client";

import { useCallback, useLayoutEffect, useState } from "react";

import type { Field } from "@/lib/types";

type Props = {
  fields: Field[];
  onChange: (data: Record<string, unknown>) => void;
  initialData?: Record<string, unknown>;
};

function emptyValueForField(f: Field): unknown {
  if (f.type === "array") return [] as string[];
  if (f.type === "select" && f.options?.length) return f.options[0];
  return "";
}

function buildEmpty(fields: Field[]): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const f of fields) {
    o[f.key] = emptyValueForField(f);
  }
  return o;
}

export function DynamicForm({ fields, onChange, initialData }: Props) {
  const [data, setData] = useState(() => ({ ...buildEmpty(fields), ...(initialData ?? {}) }));

  useLayoutEffect(() => {
    onChange({ ...buildEmpty(fields), ...(initialData ?? {}) });
    // Mount only: parent remounts when template changes via key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patch = useCallback(
    (key: string, value: unknown) => {
      setData((prev) => {
        const next = { ...prev, [key]: value };
        onChange(next);
        return next;
      });
    },
    [onChange],
  );

  if (fields.length === 0) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        This template has no fields. Add a JSON array of Field objects on the
        template.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {fields.map((f) => (
        <div key={f.key} className="flex flex-col gap-1">
          <label className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {f.label}
          </label>
          {f.type === "text" && (
            <input
              type="text"
              value={String(data[f.key] ?? "")}
              onChange={(e) => patch(f.key, e.target.value)}
              className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          )}
          {f.type === "textarea" && (
            <textarea
              value={String(data[f.key] ?? "")}
              onChange={(e) => patch(f.key, e.target.value)}
              rows={4}
              className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          )}
          {f.type === "select" && (
            <select
              value={String(data[f.key] ?? "")}
              onChange={(e) => patch(f.key, e.target.value)}
              className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            >
              {(f.options?.length ? f.options : [""]).map((opt) => (
                <option key={opt} value={opt}>
                  {opt || "(empty)"}
                </option>
              ))}
            </select>
          )}
          {f.type === "array" && (
            <textarea
              value={(
                Array.isArray(data[f.key])
                  ? (data[f.key] as unknown[])
                  : []
              )
                .map(String)
                .join("\n")}
              onChange={(e) => {
                const lines = e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean);
                patch(f.key, lines);
              }}
              rows={4}
              placeholder="One item per line"
              className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
            />
          )}
        </div>
      ))}
    </div>
  );
}
