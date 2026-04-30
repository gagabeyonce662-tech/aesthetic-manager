import Link from "next/link";

import type { EntryListItem } from "@/lib/types";

import { SmartImage } from "./SmartImage";

type Props = { entry: EntryListItem };

export function EntryCard({ entry }: Props) {
  return (
    <Link
      href={`/entry/${entry.id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm transition hover:border-zinc-300 active:scale-[0.99] active:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600 dark:active:bg-zinc-900"
    >
      <div className="relative aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-900">
        {entry.signed_image_url ? (
          <SmartImage
            src={entry.signed_image_url}
            alt={entry.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-zinc-400">
            No image
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1 p-3">
        <h2 className="line-clamp-2 text-sm font-medium text-zinc-900 group-hover:underline dark:text-zinc-100">
          {entry.title}
        </h2>
        {entry.tag_names.length > 0 && (
          <p className="line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
            {entry.tag_names.join(" · ")}
          </p>
        )}
      </div>
    </Link>
  );
}
