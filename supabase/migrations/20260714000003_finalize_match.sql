-- ============================================================
-- finalize_match: fecha a súmula de uma partida atomicamente.
--   1. Grava placar e marca a partida como 'finished'
--   2. Grava a nota de desempenho (1–10) de cada jogador presente
--   3. Recalcula a nota geral (1–5) via média móvel exponencial
--      com fator de aprendizado decrescente:
--        K_efetivo = max(0.08, 0.5 / (1 + partidas_jogadas * 0.15))
--        nova = atual + K_efetivo * (nota_jogo_em_escala_5 - atual)
--      (a nota do jogo 1–10 é convertida para a escala 1–5 dividindo por 2)
--   4. Registra antes/depois em player_rating_history (auditoria,
--      permite reprocessar caso a fórmula mude)
--
-- Rodar tudo numa função SQL garante atomicidade: ou a súmula
-- inteira entra, ou nada muda.
-- ============================================================

create or replace function public.finalize_match(
  p_match_id uuid,
  p_score jsonb,
  -- array de objetos: [{ "player_id": uuid, "performance_rating": 7.5,
  --                      "goals": 2, "assists": 1, "is_mvp": false }, ...]
  p_performances jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  perf record;
  v_current numeric;
  v_matches int;
  v_k numeric;
  v_new numeric;
  v_game_rating_5 numeric;
begin
  if not public.is_admin() then
    raise exception 'apenas administradores podem finalizar partidas';
  end if;

  if exists (select 1 from matches where id = p_match_id and status = 'finished') then
    raise exception 'partida já finalizada';
  end if;

  update matches
     set score_json = p_score,
         status = 'finished'
   where id = p_match_id;

  if not found then
    raise exception 'partida não encontrada';
  end if;

  for perf in
    select (e ->> 'player_id')::uuid as player_id,
           (e ->> 'performance_rating')::numeric as performance_rating,
           coalesce((e ->> 'goals')::int, 0) as goals,
           coalesce((e ->> 'assists')::int, 0) as assists,
           coalesce((e ->> 'is_mvp')::boolean, false) as is_mvp
      from jsonb_array_elements(p_performances) as e
  loop
    select star_rating, matches_played
      into v_current, v_matches
      from players
     where id = perf.player_id
       for update;

    if not found then
      raise exception 'jogador % não encontrado', perf.player_id;
    end if;

    -- fator de aprendizado decrescente
    v_k := greatest(0.08, 0.5 / (1 + v_matches * 0.15));
    v_game_rating_5 := perf.performance_rating / 2.0;
    v_new := round(
      least(5.0, greatest(1.0, v_current + v_k * (v_game_rating_5 - v_current))),
      2
    );

    update match_players
       set performance_rating = perf.performance_rating,
           rating_used = v_current,
           goals = perf.goals,
           assists = perf.assists,
           is_mvp = perf.is_mvp,
           present = true
     where match_id = p_match_id
       and player_id = perf.player_id;

    if not found then
      insert into match_players
        (match_id, player_id, present, rating_used,
         performance_rating, goals, assists, is_mvp)
      values
        (p_match_id, perf.player_id, true, v_current,
         perf.performance_rating, perf.goals, perf.assists, perf.is_mvp);
    end if;

    insert into player_rating_history
      (player_id, match_id, rating_before, rating_after, performance_rating)
    values
      (perf.player_id, p_match_id, v_current, v_new, perf.performance_rating);

    update players
       set star_rating = v_new,
           matches_played = v_matches + 1
     where id = perf.player_id;
  end loop;
end;
$$;

revoke execute on function public.finalize_match(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.finalize_match(uuid, jsonb, jsonb) to authenticated;
