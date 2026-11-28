-- Wicket schema. Run in the Supabase SQL editor (or `supabase db push`).
create extension if not exists pgcrypto;

create table if not exists recipients (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  display_name text not null,
  title text,
  email text not null,
  criteria jsonb,
  criteria_transcript text,
  criteria_approved boolean not null default false,
  telegram_chat_id text,
  telegram_link_code text unique,
  published boolean not null default false,
  owner_token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references recipients(id) on delete cascade,
  visitor_name text not null,
  visitor_email text not null,
  -- received -> transcribing -> evaluating -> challenge -> deliberating -> surfaced | declined
  -- needs_text: voice failed, visitor asked to type. failed: retries exhausted, kept for review.
  status text not null default 'received',
  input_mode text not null default 'voice',
  audio_path text,
  transcript text,
  challenge_question text,
  challenge_audio_path text,
  challenge_answer text,
  extracted jsonb,
  verdict jsonb,
  summary text,
  keeper_line text,
  urgency text,
  recipient_status text not null default 'new', -- new | replied | declined | deferred
  visitor_token_hash text not null,
  review_token_hash text not null,
  email_thread_id text,
  last_email_message_id text,
  ip_hash text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists submissions_recipient_idx on submissions (recipient_id, created_at desc);
create index if not exists submissions_thread_idx on submissions (email_thread_id);
create index if not exists submissions_ip_idx on submissions (recipient_id, ip_hash, created_at);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references submissions(id) on delete cascade,
  author text not null,   -- visitor | recipient | keeper
  channel text not null,  -- voice | text | email | review
  body text not null,
  external_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists messages_submission_idx on messages (submission_id, created_at);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references submissions(id) on delete cascade,
  channel text not null, -- email | telegram | visitor_email
  status text not null default 'pending', -- pending | sent | failed | skipped
  attempts int not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_submission_idx on notifications (submission_id);

-- Durable job queue. Nothing is processed before it is written here.
create table if not exists jobs (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}',
  status text not null default 'queued', -- queued | running | done | dead
  attempts int not null default 0,
  max_attempts int not null default 5,
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_ready_idx on jobs (status, run_after);

create table if not exists kv (
  key text primary key,
  value jsonb,
  updated_at timestamptz not null default now()
);

-- Claim ready jobs atomically. Stale running jobs (worker died) are reclaimed after 2 minutes.
create or replace function claim_jobs(batch int default 5)
returns setof jobs
language sql
as $$
  update jobs j
     set status = 'running', locked_at = now(), attempts = j.attempts + 1, updated_at = now()
   where j.id in (
     select id from jobs
      where (status = 'queued' and run_after <= now())
         or (status = 'running' and locked_at < now() - interval '2 minutes')
      order by run_after
      limit batch
      for update skip locked
   )
  returning j.*;
$$;

-- Lock everything down: only the service key (server / Sprites connector) can touch these tables.
alter table recipients enable row level security;
alter table submissions enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table jobs enable row level security;
alter table kv enable row level security;
-- The job claimer is for the server only.
revoke execute on function claim_jobs(int) from public, anon, authenticated;
