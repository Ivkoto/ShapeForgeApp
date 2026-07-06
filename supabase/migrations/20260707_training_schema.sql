-- Training schema: normalized tables for the Тренировки page.
-- training_info holds per-user single-row texts (goal, specifics).
-- training_notes holds list items keyed by section (goal bullets, forbidden
-- exercises, important additions, additional tips).
-- workout_days supports multiple variants per day (Ден 3 has two) and rest
-- days carry a rest_note instead of sections.
-- training_exercises holds both workout-section exercises and the global
-- groups (warmup / abs / stretching), distinguished by group_key.
-- Run once in the Supabase SQL editor (or via supabase db push).

create table if not exists public.training_info (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goal_info text,
  specifics text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.training_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  section_key text not null,
  body text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint training_notes_section_key_check check (section_key in ('goal_bullet', 'forbidden', 'important_addition', 'additional_tip'))
);

create table if not exists public.weekly_training (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_number integer not null,
  focus text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_training_day_number_check check (day_number between 1 and 7),
  constraint weekly_training_user_day_unique unique (user_id, day_number)
);

create table if not exists public.workout_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_number integer not null,
  variant integer not null default 1,
  heading text not null,
  rest_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_days_day_number_check check (day_number between 1 and 7),
  constraint workout_days_variant_check check (variant > 0),
  constraint workout_days_user_day_variant_unique unique (user_id, day_number, variant)
);

create table if not exists public.workout_sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_day_id uuid not null references public.workout_days(id) on delete cascade,
  title text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_sections_title_check check (title in ('warmup', 'main', 'final', 'cooldown')),
  constraint workout_sections_day_title_unique unique (workout_day_id, title)
);

create table if not exists public.training_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  group_key text not null,
  section_id uuid references public.workout_sections(id) on delete cascade,
  name text not null,
  sets_reps text,
  picture_url text,
  video_url text,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint training_exercises_group_key_check check (group_key in ('workout', 'warmup', 'abs', 'stretching')),
  constraint training_exercises_section_presence_check check ((group_key = 'workout') = (section_id is not null))
);

create index if not exists training_notes_user_section_sort_idx on public.training_notes (user_id, section_key, sort_order);
create index if not exists weekly_training_user_day_idx on public.weekly_training (user_id, day_number);
create index if not exists workout_days_user_day_variant_idx on public.workout_days (user_id, day_number, variant);
create index if not exists workout_sections_user_day_sort_idx on public.workout_sections (user_id, workout_day_id, sort_order);
create index if not exists workout_sections_day_idx on public.workout_sections (workout_day_id);
create index if not exists training_exercises_user_group_sort_idx on public.training_exercises (user_id, group_key, sort_order);
create index if not exists training_exercises_section_idx on public.training_exercises (section_id);

drop trigger if exists training_info_set_updated_at on public.training_info;
create trigger training_info_set_updated_at before update on public.training_info for each row execute function public.set_updated_at();

drop trigger if exists training_notes_set_updated_at on public.training_notes;
create trigger training_notes_set_updated_at before update on public.training_notes for each row execute function public.set_updated_at();

drop trigger if exists weekly_training_set_updated_at on public.weekly_training;
create trigger weekly_training_set_updated_at before update on public.weekly_training for each row execute function public.set_updated_at();

drop trigger if exists workout_days_set_updated_at on public.workout_days;
create trigger workout_days_set_updated_at before update on public.workout_days for each row execute function public.set_updated_at();

drop trigger if exists workout_sections_set_updated_at on public.workout_sections;
create trigger workout_sections_set_updated_at before update on public.workout_sections for each row execute function public.set_updated_at();

drop trigger if exists training_exercises_set_updated_at on public.training_exercises;
create trigger training_exercises_set_updated_at before update on public.training_exercises for each row execute function public.set_updated_at();

alter table public.training_info enable row level security;
alter table public.training_notes enable row level security;
alter table public.weekly_training enable row level security;
alter table public.workout_days enable row level security;
alter table public.workout_sections enable row level security;
alter table public.training_exercises enable row level security;

drop policy if exists "Users can manage own training info" on public.training_info;
create policy "Users can manage own training info"
on public.training_info
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage own training notes" on public.training_notes;
create policy "Users can manage own training notes"
on public.training_notes
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage own weekly training" on public.weekly_training;
create policy "Users can manage own weekly training"
on public.weekly_training
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage own workout days" on public.workout_days;
create policy "Users can manage own workout days"
on public.workout_days
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage own workout sections" on public.workout_sections;
create policy "Users can manage own workout sections"
on public.workout_sections
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage own training exercises" on public.training_exercises;
create policy "Users can manage own training exercises"
on public.training_exercises
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.training_info to authenticated;
grant select, insert, update, delete on public.training_notes to authenticated;
grant select, insert, update, delete on public.weekly_training to authenticated;
grant select, insert, update, delete on public.workout_days to authenticated;
grant select, insert, update, delete on public.workout_sections to authenticated;
grant select, insert, update, delete on public.training_exercises to authenticated;
