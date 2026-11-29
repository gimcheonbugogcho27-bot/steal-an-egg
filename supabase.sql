-- Supabase SQL Editor에서 실행 (steal-an-egg 프로젝트에 적용됨)
create table if not exists public.egg_players (
  id text primary key,
  nickname text not null default '플레이어',
  money double precision not null default 0,
  income double precision not null default 0,
  speed double precision not null default 0,
  discovered int not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.egg_players enable row level security;
create policy "egg read" on public.egg_players for select to anon, authenticated using (true);
create policy "egg insert" on public.egg_players for insert to anon, authenticated with check (char_length(id) between 16 and 64);
create policy "egg update" on public.egg_players for update to anon, authenticated using (true) with check (char_length(id) between 16 and 64);
create index if not exists egg_players_money_idx on public.egg_players (money desc);
