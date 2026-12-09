-- Initial schema: user data for practice, writing/speaking submissions, examiner
-- conversations, spaced review, and per-user daily AI quotas.
--
-- Security model:
-- * Every table holding user data has RLS on; policies only match rows where
--   user_id = auth.uid(), for the `authenticated` role (anonymous sign-ins included).
-- * The `anon` role (not signed in) gets nothing.
-- * ai_usage has no write policies: only the service role (Edge Functions) can
--   change quotas, through consume_ai_quota().
-- * IDs are client-generated UUIDs so offline-created rows can be synced idempotently.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  target_nclc smallint not null default 7 check (target_nclc between 4 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Create a profile for every new auth user (anonymous ones too).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- attempts: reading (CE) and listening (CO) answers
-- ---------------------------------------------------------------------------
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null,
  section text not null check (section in ('CE', 'CO')),
  target_nclc smallint not null check (target_nclc between 3 and 10),
  chosen_index smallint check (chosen_index between 0 and 3),
  correct boolean not null,
  mode text not null check (mode in ('practice', 'placement', 'mock')),
  created_at timestamptz not null default now()
);

create index attempts_user_created_idx on public.attempts (user_id, created_at desc);

alter table public.attempts enable row level security;

create policy attempts_select_own on public.attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy attempts_insert_own on public.attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy attempts_delete_own on public.attempts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- submissions: writing (EE) texts and speaking (EO) transcripts with AI feedback
-- ---------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill text not null check (skill in ('EE', 'EO')),
  task smallint not null check (task between 1 and 3),
  prompt_id text not null,
  body text not null check (char_length(body) <= 20000),
  word_count integer not null check (word_count >= 0),
  audio_path text,
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'failed')),
  feedback jsonb,
  band smallint check (band between 1 and 5),
  est_nclc smallint check (est_nclc between 1 and 10),
  model text,
  created_at timestamptz not null default now(),
  graded_at timestamptz
);

create index submissions_user_created_idx on public.submissions (user_id, created_at desc);

alter table public.submissions enable row level security;

create policy submissions_select_own on public.submissions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy submissions_insert_own on public.submissions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy submissions_update_own on public.submissions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy submissions_delete_own on public.submissions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- exam_sessions + exam_turns: AI examiner conversations (speaking)
-- ---------------------------------------------------------------------------
create table public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task smallint not null check (task between 1 and 3),
  profile_id text not null,
  scenario_id text,
  mode text not null default 'exam' check (mode in ('exam', 'pressure')),
  state jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active', 'ended', 'graded')),
  feedback jsonb,
  band smallint check (band between 1 and 5),
  est_nclc smallint check (est_nclc between 1 and 10),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index exam_sessions_user_started_idx on public.exam_sessions (user_id, started_at desc);

alter table public.exam_sessions enable row level security;

create policy exam_sessions_select_own on public.exam_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy exam_sessions_insert_own on public.exam_sessions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy exam_sessions_update_own on public.exam_sessions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy exam_sessions_delete_own on public.exam_sessions
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.exam_turns (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.exam_sessions (id) on delete cascade,
  -- Denormalised owner so the RLS check needs no join.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  turn_index integer not null check (turn_index >= 0),
  speaker text not null check (speaker in ('examiner', 'learner')),
  body text not null check (char_length(body) <= 5000),
  audio_path text,
  duration_ms integer check (duration_ms >= 0),
  response_delay_ms integer check (response_delay_ms >= 0),
  created_at timestamptz not null default now(),
  unique (session_id, turn_index)
);

create index exam_turns_user_idx on public.exam_turns (user_id);

alter table public.exam_turns enable row level security;

create policy exam_turns_select_own on public.exam_turns
  for select to authenticated using ((select auth.uid()) = user_id);
-- A turn may only be added to a session the same user owns.
create policy exam_turns_insert_own on public.exam_turns
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.exam_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- review_cards: FSRS spaced-review cards (mistakes, phrases, words)
-- ---------------------------------------------------------------------------
create table public.review_cards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id text not null,
  kind text not null check (kind in ('item', 'word', 'phrase')),
  ref_id text not null,
  front text not null,
  back text not null,
  card jsonb not null,
  due_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create index review_cards_user_due_idx on public.review_cards (user_id, due_at);

alter table public.review_cards enable row level security;

create policy review_cards_all_own on public.review_cards
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- bookmarks
-- ---------------------------------------------------------------------------
create table public.bookmarks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ref_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, ref_id)
);

alter table public.bookmarks enable row level security;

create policy bookmarks_all_own on public.bookmarks
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- ai_usage: per-user daily quota counters. Read-only for users.
-- ---------------------------------------------------------------------------
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('grade-writing', 'grade-speaking', 'examiner-turn', 'transcribe')),
  count integer not null default 0 check (count >= 0),
  primary key (user_id, day, kind)
);

alter table public.ai_usage enable row level security;

create policy ai_usage_select_own on public.ai_usage
  for select to authenticated using ((select auth.uid()) = user_id);

-- Atomically takes one unit of quota. Returns false (and changes nothing) when the
-- user is already at the limit. Only the service role may call it.
create function public.consume_ai_quota(p_user uuid, p_kind text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_limit <= 0 then
    return false;
  end if;
  insert into public.ai_usage as u (user_id, day, kind, count)
  values (p_user, (now() at time zone 'utc')::date, p_kind, 1)
  on conflict (user_id, day, kind) do update
    set count = u.count + 1
    where u.count < p_limit
  returning count into v_count;
  return v_count is not null;
end;
$$;

revoke execute on function public.consume_ai_quota(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, text, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Storage: private bucket for speaking recordings, one folder per user.
-- Files are deleted by a scheduled job after the retention period (see plan).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recordings',
  'recordings',
  false,
  15728640,
  array['audio/m4a', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/wav']
)
on conflict (id) do nothing;

create policy recordings_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy recordings_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy recordings_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
