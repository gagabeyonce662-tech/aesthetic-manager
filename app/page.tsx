import { listEntriesAction } from "@/app/actions/entries";
import { DashboardEntryGrid } from "@/components/DashboardEntryGrid";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ q?: string; tag?: string; page?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const tag = params.tag?.trim() ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  let entries: Awaited<ReturnType<typeof listEntriesAction>> = {
    items: [],
    total: 0,
    page: 1,
    pageSize: 18,
  };
  let loadError: string | null = null;
  try {
    entries = await listEntriesAction({ page, query: q, tag });
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Failed to load entries";
  }
  const totalPages = Math.max(1, Math.ceil(entries.total / entries.pageSize));
  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);
  const querySuffix = `${q ? `&q=${encodeURIComponent(q)}` : ""}${
    tag ? `&tag=${encodeURIComponent(tag)}` : ""
  }`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Entries
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Your aesthetic notes and links between them.
        </p>
      </div>

      <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search title"
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
        <input
          type="text"
          name="tag"
          defaultValue={tag}
          placeholder="Filter by tag"
          className="rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
        />
        <button
          type="submit"
          className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Apply
        </button>
      </form>

      {loadError && (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          {loadError}. Check{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">
            .env.local
          </code>{" "}
          and Supabase migration.
        </p>
      )}

      {!loadError && entries.items.length === 0 && (
        <div className="rounded border border-dashed border-zinc-300 px-4 py-8 text-center dark:border-zinc-700">
          <div className="mx-auto mb-2 h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-800" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No entries yet.{" "}
            <a href="/create" className="font-medium underline">
              Create one
            </a>
            .
          </p>
        </div>
      )}

      {!loadError && entries.items.length > 0 && (
        <DashboardEntryGrid entries={entries.items} />
      )}
      {!loadError && totalPages > 1 && (
        <div className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800">
          <a
            href={`/?page=${prevPage}${querySuffix}`}
            className={`rounded px-2 py-1 ${
              page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
            }`}
          >
            Previous
          </a>
          <span>
            Page {page} of {totalPages}
          </span>
          <a
            href={`/?page=${nextPage}${querySuffix}`}
            className={`rounded px-2 py-1 ${
              page >= totalPages
                ? "pointer-events-none opacity-40"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
            }`}
          >
            Next
          </a>
        </div>
      )}
    </div>
  );
}
