-- Vibeit Phase 6: Private visitor feedback (insert-only).
--
-- How submissions are read:
--   Open Supabase Dashboard -> Table Editor -> `feedback`.
--   Visitors can ONLY submit new rows; nobody can read, edit, or delete
--   feedback through the public API.

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  name text null check (name is null or char_length(name) <= 60),
  message text not null check (
    char_length(btrim(message)) >= 1 and char_length(message) <= 1000
  ),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant insert (name, message) on public.feedback to anon, authenticated;

drop policy if exists feedback_insert_public on public.feedback;
create policy feedback_insert_public
  on public.feedback
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(message)) >= 1
    and char_length(message) <= 1000
    and (name is null or char_length(name) <= 60)
  );
