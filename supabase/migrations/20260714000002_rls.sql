-- ============================================================
-- Row Level Security
--   Leitura: pública (anon + authenticated)
--   Escrita: apenas usuários listados em public.admins
-- ============================================================

-- Tabela de administradores. Para promover um usuário a admin,
-- insira manualmente o uuid dele (auth.users.id) aqui via SQL editor:
--   insert into public.admins (user_id) values ('<uuid-do-usuario>');
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz default now()
);

alter table public.admins enable row level security;

-- Qualquer usuário autenticado pode verificar se é admin (o app usa isso
-- para decidir se mostra a UI de edição). Ninguém escreve via API.
create policy "admins são visíveis para autenticados"
  on public.admins for select
  to authenticated
  using (true);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

-- ------------------------------------------------------------
-- players
-- ------------------------------------------------------------
alter table public.players enable row level security;

create policy "leitura pública de players"
  on public.players for select
  to anon, authenticated
  using (true);

create policy "escrita de players só para admin"
  on public.players for insert
  to authenticated
  with check (public.is_admin());

create policy "update de players só para admin"
  on public.players for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "delete de players só para admin"
  on public.players for delete
  to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------
-- matches
-- ------------------------------------------------------------
alter table public.matches enable row level security;

create policy "leitura pública de matches"
  on public.matches for select
  to anon, authenticated
  using (true);

create policy "escrita de matches só para admin"
  on public.matches for insert
  to authenticated
  with check (public.is_admin());

create policy "update de matches só para admin"
  on public.matches for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "delete de matches só para admin"
  on public.matches for delete
  to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------
-- match_players
-- ------------------------------------------------------------
alter table public.match_players enable row level security;

create policy "leitura pública de match_players"
  on public.match_players for select
  to anon, authenticated
  using (true);

create policy "escrita de match_players só para admin"
  on public.match_players for insert
  to authenticated
  with check (public.is_admin());

create policy "update de match_players só para admin"
  on public.match_players for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "delete de match_players só para admin"
  on public.match_players for delete
  to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------
-- player_rating_history (escrita só via função finalize_match)
-- ------------------------------------------------------------
alter table public.player_rating_history enable row level security;

create policy "leitura pública de rating_history"
  on public.player_rating_history for select
  to anon, authenticated
  using (true);

create policy "escrita de rating_history só para admin"
  on public.player_rating_history for insert
  to authenticated
  with check (public.is_admin());
