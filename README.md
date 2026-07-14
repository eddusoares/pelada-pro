# ⚽ Pelada Pro

WebApp mobile-first (PWA) para gestão de futebol amador: cadastro de
jogadores com nota por estrelas, **sorteio automático de times balanceados**,
súmula pós-jogo com recálculo automático de nota e histórico completo.

100% estático (Vite + React), hospedado no **GitHub Pages**, com dados no
**Supabase** (Postgres + Auth + RLS) — zero custo nos free tiers.

## Stack

- Vite + React 18 + TypeScript
- `react-router-dom` com **HashRouter** (evita 404 em refresh no GitHub Pages)
- Tailwind CSS (componentes no estilo shadcn/ui)
- TanStack Query
- Supabase via `@supabase/supabase-js` direto do client (sem backend próprio)
- PWA com `vite-plugin-pwa` (instalável, cache offline, fila de sincronização
  da súmula quando o sinal cai no campo)
- Deploy automático via GitHub Actions → branch `gh-pages`

## Setup

### 1. Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No **SQL Editor**, execute na ordem os arquivos de
   [`supabase/migrations/`](supabase/migrations/):
   1. `20260714000001_schema.sql` — tabelas e índices
   2. `20260714000002_rls.sql` — Row Level Security (leitura pública, escrita só admin)
   3. `20260714000003_finalize_match.sql` — função atômica de fechamento de súmula
3. Em **Authentication → Users**, crie o usuário administrador (email/senha).
4. Promova-o a admin no SQL Editor:
   ```sql
   insert into public.admins (user_id)
   values ('<uuid do usuário em auth.users>');
   ```

### 2. Desenvolvimento local

```bash
cp .env.example .env   # preencha com URL e anon key do Supabase
npm install
npm run dev
```

Testes (algoritmo de sorteio e fórmula de nota):

```bash
npm test
```

### 3. Deploy no GitHub Pages

1. Em **Settings → Secrets and variables → Actions**, crie os secrets
   `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
2. Em **Settings → Pages**, selecione *Deploy from a branch* → `gh-pages`.
3. Push na `main` dispara o workflow
   [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), que roda os
   testes, builda e publica `dist/` na branch `gh-pages`.

> O `base: '/pelada-pro/'` está fixado em `vite.config.ts`. Se o repositório
> tiver outro nome, ajuste lá (e o `start_url`/`scope` do manifest, no mesmo
> arquivo).

## Regras de negócio

### Nota geral (1–5 estrelas)

Após cada súmula, a nota geral é recalculada por média móvel exponencial com
fator de aprendizado decrescente (novatos ajustam rápido, veteranos
estabilizam):

```
K_efetivo = max(0.08, 0.5 / (1 + partidas_jogadas * 0.15))
nova_nota = nota_atual + K_efetivo * (nota_do_jogo/2 - nota_atual)
```

A nota de desempenho do dia é dada em escala **1–10** e convertida para a
escala de 5 estrelas (÷2) antes da média. Cada atualização grava
antes/depois em `player_rating_history`, permitindo reprocessar o histórico
caso a fórmula mude. O cálculo oficial roda **dentro do Postgres**
(`finalize_match`), garantindo atomicidade; a mesma fórmula existe em
`src/lib/rating.ts` para pré-visualização na UI e testes.

### Sorteio de times (`src/lib/sorteio.ts`)

1. Goleiros são distribuídos 1 por time (nunca dois no mesmo time enquanto
   houver time sem goleiro).
2. Jogadores de linha entram por **draft serpentino** em ordem de nota.
3. **Otimização local por swaps**: troca pares entre times enquanto o desvio
   padrão das somas de nota diminuir (limite de 500 iterações).
4. Resultado exibe soma, média e diferença de força entre os times.

## Permissões

- **Leitura**: pública (qualquer pessoa com o link vê elenco, sorteios e
  histórico, sem login).
- **Escrita**: somente usuários na tabela `admins`, garantido por RLS no
  banco — a UI apenas esconde os controles.

## Offline

- Service worker faz cache do app shell e das últimas respostas do Supabase
  (estratégia *network-first*): elenco e histórico já carregados continuam
  visíveis sem sinal.
- **Súmula offline**: se salvar sem conexão, ela entra numa fila em
  `localStorage` e é reenviada automaticamente quando a internet volta.

## Estrutura

```
src/
  lib/          sorteio.ts, rating.ts (+ testes), supabase.ts, offline-queue.ts
  hooks/        useAuth, useData (TanStack Query), usePresence
  components/   Layout (nav inferior), StarRating, ui/ (button, card, ...)
  pages/        Elenco, Sorteio, Súmula, Partidas, Detalhe, Perfil, Login
supabase/
  migrations/   schema, RLS, finalize_match
scripts/
  generate-icons.mjs   regenera os ícones do PWA
```
