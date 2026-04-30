"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { bulkDeleteEntriesAction } from "@/app/actions/entries";
import type { EntryListItem } from "@/lib/types";

import { EntryCard } from "./EntryCard";

type Props = {
  entries: EntryListItem[];
};

export function DashboardEntryGrid({ entries }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);

  const allSelected = useMemo(
    () => entries.length > 0 && selected.length === entries.length,
    [entries.length, selected.length],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelected(allSelected ? [] : entries.map((e) => e.id))}
          className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          {allSelected ? "Unselect all" : "Select all"}
        </button>
        <button
          type="button"
          disabled={pending || selected.length === 0}
          onClick={async () => {
            if (!window.confirm(`Delete ${selected.length} selected entries?`)) return;
            setPending(true);
            const res = await bulkDeleteEntriesAction(selected);
            setPending(false);
            if (res.ok) {
              setSelected([]);
              router.refresh();
            }
          }}
          className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-400"
        >
          {pending ? "Deleting..." : `Delete selected (${selected.length})`}
        </button>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((e) => (
          <li key={e.id} className="flex flex-col gap-1">
            <label className="flex items-center gap-1 text-xs text-zinc-500">
              <input
                type="checkbox"
                checked={selected.includes(e.id)}
                onChange={(event) => {
                  if (event.target.checked) {
                    setSelected((prev) => [...new Set([...prev, e.id])]);
                  } else {
                    setSelected((prev) => prev.filter((id) => id !== e.id));
                  }
                }}
              />
              Select
            </label>
            <EntryCard entry={e} />
          </li>
        ))}
      </ul>
    </div>
  );
}
