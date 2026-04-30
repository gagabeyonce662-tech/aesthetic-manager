// app/templates/page.tsx

import { listTemplatesAction } from "@/app/actions/templates";
import { CreateTemplateForm } from "@/components/CreateTemplateForm";
import { TemplateListManager } from "@/components/TemplateListManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Templates",
};

export default async function TemplatesPage() {
  const templates = await listTemplatesAction();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Templates
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          A template is a JSON array of fields (key, type, label, optional
          options).
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="text-sm font-semibold">New template</h2>
        <CreateTemplateForm />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          All templates
        </h2>
        {templates.length === 0 ? (
          <p className="rounded border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500 dark:border-zinc-700">
            None yet. Create your first reusable schema template.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {templates.map((t) => (
              <TemplateListManager key={t.id} template={t} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
