import { listTemplatesAction } from "@/app/actions/templates";
import { CreateEntryForm } from "@/components/CreateEntryForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create entry",
};

export default async function CreatePage() {
  const templates = await listTemplatesAction();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Create entry
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Upload an image, pick a template, fill fields, tag, and link.
        </p>
      </div>
      <CreateEntryForm templates={templates} />
    </div>
  );
}
