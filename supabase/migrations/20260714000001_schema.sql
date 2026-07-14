-- ============================================================
-- Pelada Pro — schema inicial
-- ============================================================

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_url text,
  position text check (position in ('goleiro', 'zagueiro', 'meio', 'atacante')),
  star_rating numeric(3,2) not null default 3.0
    check (star_rating >= 1.0 and star_rating <= 5.0),
  matches_played int not null default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  match_date date not null,
  location text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'drafted', 'finished')),
  score_json jsonb,
  admin_id uuid references auth.users (id),
  created_at timestamptz default now()
);

create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  player_id uuid not null references public.players (id),
  team_label text,
  present boolean not null default true,
  rating_used numeric(3,2),
  -- desempenho do dia na escala 1–10 (numeric(4,2) para comportar 10.00)
  performance_rating numeric(4,2)
    check (performance_rating is null or (performance_rating >= 1 and performance_rating <= 10)),
  goals int default 0,
  assists int default 0,
  is_mvp boolean default false,
  unique (match_id, player_id)
);

create table if not exists public.player_rating_history (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id),
  match_id uuid not null references public.matches (id),
  rating_before numeric(3,2),
  rating_after numeric(3,2),
  performance_rating numeric(4,2),
  created_at timestamptz default now()
);

create index if not exists idx_match_players_match on public.match_players (match_id);
create index if not exists idx_match_players_player on public.match_players (player_id);
create index if not exists idx_rating_history_player on public.player_rating_history (player_id, created_at);
create index if not exists idx_matches_date on public.matches (match_date desc);
