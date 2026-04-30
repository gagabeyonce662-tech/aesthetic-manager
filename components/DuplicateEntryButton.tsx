"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { duplicateEntryAction } from "@/app/actions/entries";

type Props = { entryId: string };

export function DuplicateEntryButton({ entryId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          const res = await duplicateEntryAction(entryId);
          setPending(false);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.push(`/entry/${res.id}`);
          router.refresh();
        }}
        className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        {pending ? "Duplicating..." : "Duplicate"}
      </button>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
