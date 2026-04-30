import Link from "next/link";
import { notFound } from "next/navigation";

import { getEntryByIdAction } from "@/app/actions/entries";
import { DeleteEntryButton } from "@/components/DeleteEntryButton";
import { DuplicateEntryButton } from "@/components/DuplicateEntryButton";
import { LightboxImage } from "@/components/LightboxImage";
import { parseFieldsFromSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const detail = await getEntryByIdAction(id);
  return { title: detail?.entry.title ?? "Entry" };
}

function formatValue(value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default async function EntryPage({ params }: Props) {
  const { id } = await params;
  const detail = await getEntryByIdAction(id);
  if (!detail) notFound();

  const { entry, template, tag_names, outgoing_links, incoming_links, signed_image_url } = detail;
  const fields = template
    ? parseFieldsFromSchema(template.schema)
    : [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <Link
          href="/"
          className="text-sm text-zinc-500 hover:text-zinc-800 active:text-zinc-900 dark:hover:text-zinc-200"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {entry.title}
        </h1>
        {template && (
          <p className="mt-1 text-sm text-zinc-500">
            Template: {template.name}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/entry/${entry.id}/edit`}
            className="rounded border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Edit entry
          </Link>
          <DeleteEntryButton entryId={entry.id} />
          <DuplicateEntryButton entryId={entry.id} />
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        {signed_image_url ? (
          <LightboxImage
            src={signed_image_url}
            alt={entry.title}
            className="max-h-[min(55vh,520px)] w-full object-contain sm:max-h-[min(70vh,720px)]"
          />
        ) : (
          <div className="flex aspect-video items-center justify-center text-sm text-zinc-400">
            No image
          </div>
        )}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Details
        </h2>
        <dl className="grid gap-3">
          {fields.length === 0 && (
            <p className="text-sm text-zinc-500">No template fields.</p>
          )}
          {fields.map((f) => (
            <div
              key={f.key}
              className="rounded border border-zinc-200 px-3 py-2 dark:border-zinc-800"
            >
              <dt className="text-xs font-medium text-zinc-500">{f.label}</dt>
              <dd className="mt-0.5 text-sm text-zinc-900 dark:text-zinc-100">
                {formatValue(entry.data[f.key])}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {tag_names.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Tags
          </h2>
          <ul className="flex flex-wrap gap-2">
            {tag_names.map((t) => (
              <li
                key={t}
                className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      {outgoing_links.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Linked entries
          </h2>
          <ul className="flex flex-col gap-2">
            {outgoing_links.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/entry/${l.to_entry_id}`}
                  className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline active:underline dark:text-zinc-100"
                >
                  {l.to_title ?? l.to_entry_id}
                </Link>
                <span className="text-sm text-zinc-500"> — {l.type}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {incoming_links.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Linked from
          </h2>
          <ul className="flex flex-col gap-2">
            {incoming_links.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/entry/${l.from_entry_id}`}
                  className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline active:underline dark:text-zinc-100"
                >
                  {l.from_title ?? l.from_entry_id}
                </Link>
                <span className="text-sm text-zinc-500"> — {l.type}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Link graph
        </h2>
        <div className="rounded border border-zinc-200 p-3 text-sm dark:border-zinc-800">
          <p className="font-medium">{entry.title}</p>
          {outgoing_links.map((l) => (
            <p key={l.id} className="text-zinc-600 dark:text-zinc-400">
              → {l.to_title ?? l.to_entry_id} ({l.type})
            </p>
          ))}
          {incoming_links.map((l) => (
            <p key={l.id} className="text-zinc-600 dark:text-zinc-400">
              ← {l.from_title ?? l.from_entry_id} ({l.type})
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
