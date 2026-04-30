export type FieldType = "text" | "textarea" | "select" | "array";

export type Field = {
  key: string;
  type: FieldType;
  label: string;
  options?: string[];
};

export type TemplateRow = {
  id: string;
  name: string;
  schema: unknown;
  created_at: string;
};

export type EntryRow = {
  id: string;
  title: string;
  image_url: string | null;
  template_id: string | null;
  data: Record<string, unknown>;
  created_at: string;
};

export type EntryLinkRow = {
  id: string;
  to_entry_id: string;
  type: string;
  to_title?: string;
};

export type IncomingEntryLinkRow = {
  id: string;
  from_entry_id: string;
  type: string;
  from_title?: string;
};

export type EntryListItem = EntryRow & {
  tag_names: string[];
  signed_image_url: string | null;
};
