-- Regime pauses: periods during which regime progress is frozen.
-- end_date is null while the pause is still open (no end date yet).
-- Run once in the Supabase SQL editor (or via supabase db push).

create table if not exists public.regime_pauses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint regime_pauses_dates_check check (end_date is null or end_date >= start_date)
);

create index if not exists regime_pauses_user_start_idx on public.regime_pauses (user_id, start_date);

drop trigger if exists regime_pauses_set_updated_at on public.regime_pauses;
create trigger regime_pauses_set_updated_at before update on public.regime_pauses for each row execute function public.set_updated_at();

alter table public.regime_pauses enable row level security;

drop policy if exists "Users can manage own regime pauses" on public.regime_pauses;
create policy "Users can manage own regime pauses"
on public.regime_pauses
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.regime_pauses to authenticated;
