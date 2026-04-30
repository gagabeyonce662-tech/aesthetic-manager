"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { searchEntriesAction } from "@/app/actions/entries";

const PRESET_TYPES = [
  "same_typography",
  "similar_layout",
  "inspired_by",
] as const;

export type LinkDraft = { toEntryId: string; type: string; title: string };

type Props = {
  excludeEntryId?: string;
  links: LinkDraft[];
  onChange: (links: LinkDraft[]) => void;
};

export function LinkPicker({ excludeEntryId, links, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ id: string; title: string }[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchPending, setSearchPending] = useState(false);
  const [typePreset, setTypePreset] = useState<string>(PRESET_TYPES[0]);
  const [typeCustom, setTypeCustom] = useState("");

  const effectiveType = useMemo(
    () => (typeCustom.trim() ? typeCustom.trim() : typePreset),
    [typeCustom, typePreset],
  );

  useEffect(() => {
    let cancelled = false;
    const q = query.trim();

    if (q.length < 1) {
      const clearId = window.setTimeout(() => {
        if (!cancelled) setResults([]);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(clearId);
      };
    }

    const searchId = window.setTimeout(() => {
      if (cancelled) return;
      setSearchPending(true);
      void searchEntriesAction(q, excludeEntryId)
        .then((rows) => {
          if (!cancelled) {
            setResults(rows);
            setActiveIndex(0);
          }
        })
        .finally(() => {
          if (!cancelled) setSearchPending(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(searchId);
    };
  }, [query, excludeEntryId]);

  const addLink = useCallback(
    (row: { id: string; title: string }) => {
      if (links.some((l) => l.toEntryId === row.id)) return;
      onChange([
        ...links,
        {
          toEntryId: row.id,
          type: effectiveType,
          title: row.title,
        },
      ]);
      setQuery("");
      setResults([]);
      setActiveIndex(0);
    },
    [effectiveType, links, onChange],
  );

  const remove = useCallback(
    (id: string) => {
      onChange(links.filter((l) => l.toEntryId !== id));
    },
    [links, onChange],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <select
          value={typePreset}
          onChange={(e) => setTypePreset(e.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        >
          {PRESET_TYPES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={typeCustom}
          onChange={(e) => setTypeCustom(e.target.value)}
          placeholder="Custom type (optional)"
          className="min-w-[10rem] flex-1 rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (!results.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((v) => Math.min(results.length - 1, v + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((v) => Math.max(0, v - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            addLink(results[activeIndex]);
          } else if (e.key === "Escape") {
            setResults([]);
          }
        }}
        placeholder="Search entries by title…"
        className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
      />
      {searchPending && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Searching...</p>
      )}
      {results.length > 0 && (
        <ul className="max-h-40 overflow-auto rounded border border-zinc-200 dark:border-zinc-700">
          {results.map((r, index) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => addLink(r)}
                className={`flex w-full items-center justify-between px-2 py-1.5 text-left text-sm hover:bg-zinc-100 active:bg-zinc-200 dark:hover:bg-zinc-800 dark:active:bg-zinc-700 ${
                  activeIndex === index ? "bg-zinc-100 dark:bg-zinc-800" : ""
                }`}
              >
                <span className="truncate">{r.title}</span>
                <span className="shrink-0 text-xs text-zinc-400">Add</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {links.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {links.map((l) => (
            <li
              key={l.toEntryId}
              className="flex items-center justify-between gap-2 rounded border border-zinc-200 px-2 py-1 dark:border-zinc-700"
            >
              <span className="min-w-0 truncate">
                <span className="font-medium">{l.title}</span>
                <span className="text-zinc-500"> — {l.type}</span>
              </span>
              <button
                type="button"
                onClick={() => remove(l.toEntryId)}
                className="shrink-0 text-zinc-500 hover:text-zinc-900 active:text-zinc-950 dark:hover:text-zinc-200"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
