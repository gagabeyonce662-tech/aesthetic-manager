import Link from "next/link";
import { notFound } from "next/navigation";

import { getEntryByIdAction } from "@/app/actions/entries";
import { EditEntryForm } from "@/components/EditEntryForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EditEntryPage({ params }: Props) {
  const { id } = await params;
  const detail = await getEntryByIdAction(id);
  if (!detail) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <Link
          href={`/entry/${id}`}
          className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          ← Back to entry
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Edit entry
        </h1>
      </div>
      <EditEntryForm detail={detail} />
    </div>
  );
}
