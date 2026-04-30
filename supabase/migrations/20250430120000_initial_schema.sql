-- Extensions
create extension if not exists "pgcrypto";

-- Templates: schema is JSON array of Field definitions
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  schema jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Entries: image_url holds object path within bucket entries/{path}
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text,
  template_id uuid references public.templates (id) on delete restrict,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index entries_created_at_idx on public.entries (created_at desc);
create index entries_template_id_idx on public.entries (template_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create index tags_name_lower_idx on public.tags (lower(name));

create table public.entry_tags (
  entry_id uuid not null references public.entries (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (entry_id, tag_id)
);

create table public.links (
  id uuid primary key default gen_random_uuid(),
  from_entry_id uuid not null references public.entries (id) on delete cascade,
  to_entry_id uuid not null references public.entries (id) on delete cascade,
  type text not null,
  constraint links_no_self check (from_entry_id <> to_entry_id),
  unique (from_entry_id, to_entry_id, type)
);

create index links_from_idx on public.links (from_entry_id);
create index links_to_idx on public.links (to_entry_id);

-- RLS: enabled; no policies for anon/authenticated = deny. Service role bypasses RLS.
alter table public.templates enable row level security;
alter table public.entries enable row level security;
alter table public.tags enable row level security;
alter table public.entry_tags enable row level security;
alter table public.links enable row level security;

-- Private bucket for entry images; server uses service role for upload + signed URLs
insert into storage.buckets (id, name, public)
values ('entries', 'entries', false)
on conflict (id) do nothing;
