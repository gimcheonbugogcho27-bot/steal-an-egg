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

-- 공유 알 판정용 (먼저 insert한 사람이 가져감)
create table if not exists public.egg_claims (k text primary key, cid bigint not null, ped int not null, gen int not null default 0, by text, ms bigint not null, at timestamptz not null default now());
create index if not exists egg_claims_cid_idx on public.egg_claims (cid);
alter table public.egg_claims enable row level security;
create policy "claims read" on public.egg_claims for select to anon, authenticated using (true);
create policy "claims insert" on public.egg_claims for insert to anon, authenticated with check (char_length(k) <= 64 and ped >= -1 and ped < 1000 and gen >= 0 and gen < 100000);
