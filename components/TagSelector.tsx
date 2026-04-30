"use client";

import { useCallback, useEffect, useState } from "react";

import { suggestTagsAction } from "@/app/actions/entries";

type Props = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

export function TagSelector({ tags, onChange }: Props) {
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    const q = input.trim();
    if (!q) return;
    const id = window.setTimeout(() => {
      void suggestTagsAction(q).then((rows) => setSuggestions(rows));
    }, 200);
    return () => window.clearTimeout(id);
  }, [input]);

  const add = useCallback((raw?: string) => {
    const t = (raw ?? input).trim().toLowerCase();
    if (!t) return;
    if (tags.some((tag) => tag.toLowerCase() === t)) {
      setInput("");
      return;
    }
    onChange([...tags, t]);
    setInput("");
    setSuggestions([]);
  }, [input, onChange, tags]);

  const remove = useCallback(
    (name: string) => {
      onChange(tags.filter((x) => x !== name));
    },
    [onChange, tags],
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => {
            const next = e.target.value;
            setInput(next);
            if (!next.trim()) setSuggestions([]);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Tag name"
          className="min-w-0 flex-1 rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
        <button
          type="button"
          onClick={() => add()}
          className="rounded bg-zinc-900 px-3 py-1.5 text-sm text-white active:opacity-90 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Add
        </button>
      </div>
      {suggestions.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {suggestions
            .filter((s) => !tags.some((tag) => tag.toLowerCase() === s.toLowerCase()))
            .map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => add(s)}
                  className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  + {s}
                </button>
              </li>
            ))}
        </ul>
      )}
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <li
              key={t}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {t}
              <button
                type="button"
                onClick={() => remove(t)}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50"
                aria-label={`Remove ${t}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
