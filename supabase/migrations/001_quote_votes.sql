-- Vibeit Phase 4: Anonymous quote voting with Row Level Security (RLS).
--
-- Dashboard setup required before voting works:
--   Authentication -> Sign In / Providers -> Enable "Anonymous Sign-Ins".
--
-- Security model:
--   - Anonymous sign-in assigns role `authenticated` with a unique `auth.uid()`.
--   - `anon` has ZERO direct privileges on `public.quote_votes`.
--   - Authenticated users can only SELECT, INSERT, UPDATE, or DELETE their own rows.
--   - Public counts are exposed exclusively through the aggregate-only RPC
--     `public.get_quote_vote_totals()`, which never returns `user_id`.

create table if not exists public.quote_votes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Extend this allowlist whenever new authors or quotes are added to src/data/authors.js.
  quote_id text not null check (quote_id in (
    'diogenes-1',
    'diogenes-2',
    'diogenes-3',
    'franz-kafka-1',
    'franz-kafka-2',
    'franz-kafka-3',
    'niccolo-machiavelli-1',
    'niccolo-machiavelli-2',
    'niccolo-machiavelli-3'
  )),
  version text not null check (version in ('original', 'honest', 'funny')),
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, quote_id, version)
);

create index if not exists quote_votes_quote_version_idx
  on public.quote_votes (quote_id, version);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;

drop trigger if exists quote_votes_set_updated_at on public.quote_votes;
create trigger quote_votes_set_updated_at
  before update on public.quote_votes
  for each row
  execute function public.set_updated_at();

alter table public.quote_votes enable row level security;

revoke all on public.quote_votes from anon, authenticated;
grant select, insert, update, delete on public.quote_votes to authenticated;

drop policy if exists quote_votes_select_own on public.quote_votes;
create policy quote_votes_select_own
  on public.quote_votes
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists quote_votes_insert_own on public.quote_votes;
create policy quote_votes_insert_own
  on public.quote_votes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists quote_votes_update_own on public.quote_votes;
create policy quote_votes_update_own
  on public.quote_votes
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists quote_votes_delete_own on public.quote_votes;
create policy quote_votes_delete_own
  on public.quote_votes
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.get_quote_vote_totals()
returns table (
  quote_id text,
  version text,
  upvotes bigint,
  downvotes bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    qv.quote_id,
    qv.version,
    count(*) filter (where qv.vote = 1) as upvotes,
    count(*) filter (where qv.vote = -1) as downvotes
  from public.quote_votes as qv
  group by qv.quote_id, qv.version;
$$;

revoke all on function public.get_quote_vote_totals() from public;
grant execute on function public.get_quote_vote_totals() to anon, authenticated;
