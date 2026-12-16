create table if not exists run_tokens (
  token text primary key,
  created_at timestamptz not null default now(),
  used_at timestamptz
);

create table if not exists scores (
  id text primary key,
  nickname text not null check (char_length(nickname) between 1 and 16),
  score integer not null check (score between 1 and 400),
  duration_ms integer not null check (duration_ms >= 0),
  delete_token_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists scores_rank on scores (score desc, created_at asc);
create index if not exists scores_created on scores (created_at desc);

create table if not exists rate_hits (
  id bigserial primary key,
  ip_hash text not null,
  kind text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_hits_lookup on rate_hits (ip_hash, kind, created_at desc);
