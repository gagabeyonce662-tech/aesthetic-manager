"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteEntryAction } from "@/app/actions/entries";

type Props = {
  entryId: string;
};

export function DeleteEntryButton({ entryId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          if (!window.confirm("Delete this entry? This cannot be undone.")) return;
          setPending(true);
          setError(null);
          const res = await deleteEntryAction(entryId);
          setPending(false);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.push("/");
          router.refresh();
        }}
        className="rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
      >
        {pending ? "Deleting..." : "Delete entry"}
      </button>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
