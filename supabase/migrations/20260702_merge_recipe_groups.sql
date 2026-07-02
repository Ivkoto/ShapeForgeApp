-- Merge recipe groups: "Обяд" + "Вечеря" → "Основни".
-- Run once in the Supabase SQL editor (or via supabase db push).

-- 1) Rename "Обяд" to "Основни" (keeps its recipes).
update public.recipe_groups
set name = 'Основни', slug = 'osnovni'
where name = 'Обяд';

-- 1b) Users that have "Вечеря" but no "Основни" group yet: rename "Вечеря" instead.
update public.recipe_groups g
set name = 'Основни', slug = 'osnovni'
where g.name = 'Вечеря'
  and not exists (
    select 1
    from public.recipe_groups g2
    where g2.user_id = g.user_id
      and g2.name = 'Основни'
  );

-- 2) Move recipes from "Вечеря" into the same user's "Основни" group,
--    appended after the existing recipes. Recipes must move before the
--    group is deleted (recipes.group_id cascades on delete).
update public.recipes r
set group_id = m.target_id,
    sort_order = r.sort_order + m.sort_offset
from (
  select
    s.id as source_id,
    t.id as target_id,
    coalesce(
      (select max(r2.sort_order) + 1 from public.recipes r2 where r2.group_id = t.id),
      0
    ) as sort_offset
  from public.recipe_groups s
  join public.recipe_groups t
    on t.user_id = s.user_id and t.name = 'Основни'
  where s.name = 'Вечеря'
) m
where r.group_id = m.source_id;

-- 3) Remove the now-empty "Вечеря" groups.
delete from public.recipe_groups
where name = 'Вечеря';
