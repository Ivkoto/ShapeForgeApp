# ShapeForge Database Schema

Този документ описва текущата production-ready структура за хранителната част на ShapeForge.

SQL migration-ът вече съществува в `supabase/migrations/20260608_food_schema.sql`.
Private seed script-ът се държи локално в `local/seed_initial_food_data.sql` и не се commit-ва, защото съдържа реални потребителски данни.

## Общи принципи

- UI текстовете и реалните потребителски данни остават на **български език**.
- Таблици, колони, enum стойности, функции и code entities са на **английски език**.
- Всички user-owned таблици имат `user_id`, за да може един и същ профил да се използва от няколко устройства.
- Supabase Auth остава източникът на login identity чрез `auth.users`.
- Row Level Security трябва да бъде включен за всички user-owned таблици.
- RLS политиките трябва да филтрират по `user_id = (select auth.uid())`.
- `authenticated` role трябва да има нужните `grant select, insert, update, delete` права върху user-owned таблиците. RLS филтрира редовете, grant-овете позволяват достъп през Supabase Data API.
- Всички foreign key колони и често филтрирани колони трябва да имат индекси.
- Тренировките остават отделен future module и не блокират хранителната схема.

## Schema Overview

```text
auth.users
  -> profiles
  -> body_measurements
  -> daily_targets
  -> supplements
  -> advice_items
  -> plan_info_cards
  -> program_months
       -> meal_plan_days
            -> meal_plan_entries
       -> shopping_items
  -> shopping_categories
  -> recipe_groups
       -> recipes
            -> recipe_ingredients
            -> recipe_months
```

## Core User Tables

### `profiles`

Една таблица за user-level настройки.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key, references `auth.users(id)` |
| `display_name` | `text` | Optional |
| `plan_start_date` | `date` | Стартова дата на режима |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- `id` references `auth.users(id)` on delete cascade.

Indexes:

- Primary key on `id`.

### `body_measurements`

Множество измервания във времето.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `measured_on` | `date` | Избира се само чрез calendar date picker |
| `height_cm` | `numeric(6,2)` | Ръст |
| `neck_cm` | `numeric(6,2)` | Врат |
| `waist_navel_cm` | `numeric(6,2)` | Талия на ниво пъп |
| `waist_above_cm` | `numeric(6,2)` | Талия 3 см над пъпа |
| `hips_cm` | `numeric(6,2)` | Ханш |
| `thigh_cm` | `numeric(6,2)` | Бедро |
| `calf_cm` | `numeric(6,2)` | Прасец |
| `bicep_cm` | `numeric(6,2)` | Бицепс |
| `bust_cm` | `numeric(6,2)` | Бюст |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Measurement values must be positive when present.
- `measured_on` is required.

Indexes:

- `(user_id, measured_on desc)`.

### `daily_targets`

Текущите дневни цели за калории, макроси и вода.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `calories` | `integer` | Калориен прием |
| `deviation_percent` | `numeric(5,2)` | Допустимо отклонение |
| `carbs_percent` | `numeric(5,2)` | Въглехидрати % |
| `carbs_calories` | `integer` | Въглехидрати kcal |
| `carbs_grams` | `numeric(7,2)` | Въглехидрати гр. |
| `protein_percent` | `numeric(5,2)` | Белтъчини % |
| `protein_calories` | `integer` | Белтъчини kcal |
| `protein_grams` | `numeric(7,2)` | Белтъчини гр. |
| `fat_percent` | `numeric(5,2)` | Мазнини % |
| `fat_calories` | `integer` | Мазнини kcal |
| `fat_grams` | `numeric(7,2)` | Мазнини гр. |
| `water_text` | `text` | Свободен текст за вода |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- `user_id` should be unique for v1, because there is one active target set per profile.
- Numeric values must be positive when present.

Indexes:

- Unique index on `user_id`.

## Plan Page Content

### `supplements`

Препоръчителни добавки.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `name` | `text` | Име |
| `url` | `text` | Link |
| `intake` | `text` | Прием |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Indexes:

- `(user_id, sort_order)`.

### `advice_items`

Списъкът със съвети от страницата `План`.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `body` | `text` | Текст на съвета |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Indexes:

- `(user_id, sort_order)`.

### `plan_info_cards`

Обща структура за секциите с cards: `Хранене навън`, `Макроси`, `Обща информация`.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `section_key` | `text` | `eating_out`, `macros`, `general_info` |
| `title` | `text` | Bold heading |
| `body` | `text` | Formatted body text |
| `emphasis` | `text` | Optional accent text |
| `sort_order` | `integer` | Order inside section |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- `section_key` should be limited to known values.

Indexes:

- `(user_id, section_key, sort_order)`.

## Program Months

### `program_months`

Обща таблица за месеците на режима. Използва се от `Режим`, `Пазар` и `Рецепти`.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `month_number` | `integer` | 1, 2, 3 |
| `label` | `text` | `МЕСЕЦ 1`, `МЕСЕЦ 2`, `МЕСЕЦ 3` |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Unique `(user_id, month_number)`.
- `month_number > 0`.

Indexes:

- `(user_id, sort_order)`.

## Regime Page

### `meal_plan_days`

Дните за всеки месец от хранителния режим.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `month_id` | `uuid` | References `program_months(id)` |
| `day_number` | `integer` | 1-7 |
| `label` | `text` | `ДЕН 1`, `ДЕН 2`, etc. |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Unique `(month_id, day_number)`.
- `day_number between 1 and 7`.

Indexes:

- `(user_id, month_id, day_number)`.

### `meal_plan_entries`

Петте хранения за всеки ден.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `day_id` | `uuid` | References `meal_plan_days(id)` |
| `meal_slot` | `text` | `breakfast`, `morning_snack`, `lunch`, `afternoon_snack`, `dinner` |
| `title` | `text` | Основен текст на храненето |
| `subtitle` | `text` | Допълнителен текст, например `Салата` |
| `highlight` | `text` | Например `Хладка вода` |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Unique `(day_id, meal_slot)`.
- `meal_slot` should be limited to the five known values.

Indexes:

- `(user_id, day_id, sort_order)`.

## Shopping Page

### `shopping_categories`

Категориите в страницата `Пазар`.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `name` | `text` | Bulgarian display name |
| `slug` | `text` | English stable key |
| `icon_key` | `text` | Optional UI icon key |
| `color_key` | `text` | Optional UI color key |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Unique `(user_id, slug)`.

Indexes:

- `(user_id, sort_order)`.

### `shopping_items`

Продуктите за пазаруване по месец и категория.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `month_id` | `uuid` | References `program_months(id)` |
| `category_id` | `uuid` | References `shopping_categories(id)` |
| `name` | `text` | Product name |
| `quantity` | `text` | Quantity as display text |
| `is_checked` | `boolean` | Shopping checkbox state |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Notes:

- `quantity` stays `text` because the current source data mixes grams, counts, choices and empty values.

Indexes:

- `(user_id, month_id, category_id, sort_order)`.
- `(category_id)`.

## Recipes Page

### `recipe_groups`

Групите рецепти: `Закуска`, `Снак`, `Обяд`, `Вечеря`.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `name` | `text` | Bulgarian display name |
| `slug` | `text` | `breakfast`, `snack`, `lunch`, `dinner` |
| `icon_key` | `text` | Optional UI icon key |
| `color_key` | `text` | Optional UI color key |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Constraints:

- Unique `(user_id, slug)`.

Indexes:

- `(user_id, sort_order)`.

### `recipes`

Основната таблица с рецепти.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `group_id` | `uuid` | References `recipe_groups(id)` |
| `name` | `text` | Recipe title |
| `preparation` | `text` | Instructions |
| `servings` | `integer` | Optional number of servings |
| `sort_order` | `integer` | Order inside group |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Indexes:

- `(user_id, group_id, sort_order)`.
- `(group_id)`.

### `recipe_ingredients`

Съставките на всяка рецепта.

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users(id)` |
| `recipe_id` | `uuid` | References `recipes(id)` |
| `name` | `text` | Ingredient display text |
| `quantity` | `text` | Quantity as display text |
| `sort_order` | `integer` | Display order |
| `created_at` | `timestamptz` | Default `now()` |
| `updated_at` | `timestamptz` | Updated on change |

Notes:

- `quantity` stays `text` for v1 because the recipe source data mixes `г`, `бр`, free text and optional values.

Indexes:

- `(user_id, recipe_id, sort_order)`.
- `(recipe_id)`.

### `recipe_months`

Many-to-many връзка между рецепти и месеци.

Това е важно, защото една рецепта може да участва в повече от един месец, а един месец съдържа много рецепти. Не трябва да се използва единичен `month_id` в `recipes`.

| Column | Type | Notes |
|---|---|---|
| `recipe_id` | `uuid` | References `recipes(id)` |
| `month_id` | `uuid` | References `program_months(id)` |
| `user_id` | `uuid` | References `auth.users(id)` |
| `created_at` | `timestamptz` | Default `now()` |

Constraints:

- Primary key `(recipe_id, month_id)`.

Indexes:

- `(user_id, month_id)`.
- `(month_id)`.

## RLS Model

All public tables should have RLS enabled.

Base policy pattern:

```sql
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id)
```

Recommended policy shape per table:

- `select`: user can read own rows.
- `insert`: user can insert own rows.
- `update`: user can update own rows.
- `delete`: user can delete own rows.

For `profiles`, the owner column is `id`, so the policy should compare:

```sql
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id)
```

## Seed Strategy

Seed should be per user.

Current manual flow:

1. User registers and confirms email.
2. Run `local/seed_initial_food_data.sql` in Supabase SQL Editor to create/update the seed function.
3. Execute:

```sql
select public.seed_shape_forge_initial_data_for_user('USER_ID_HERE');
```

4. The function deletes and recreates food/recipe/shopping seed data for that target user only. It does not delete other users.
5. App then loads from normalized tables.

The seed function creates:

   - `profiles`
   - `daily_targets`
   - `program_months`
   - static page content
   - meal plan data
   - shopping data
   - recipe groups, recipes, ingredients and recipe-month links

Seed source:

- `docs/seed-data.md` is the source of truth for human-readable seed content.
- `local/seed_initial_food_data.sql` should stay synchronized with `docs/seed-data.md`.
- `docs/initial-data.md` keeps page/structure notes and implementation context.

## Migration Strategy From Local App State

The app is being moved page by page from local/hardcoded state to normalized Supabase tables.

Current transition:

1. Schema, RLS policies and grants are in the migration file.
2. Seed data is created per user through the private local seed script.
3. `План` reads/writes normalized tables.
4. `Режим` reads/writes normalized tables.
5. `Пазар` is in active integration/review.
6. `Рецепти`, `Контакти` and `Тренировки` remain to be migrated or designed.
7. LocalStorage should be treated as temporary UI/local cache, not source of truth for migrated pages.

Suggested migration order:

1. `profiles`, `daily_targets`, `body_measurements`, `supplements`, `advice_items`, `plan_info_cards`. Done for `План`.
2. `program_months`, `meal_plan_days`, `meal_plan_entries`. Done for `Режим`.
3. `shopping_categories`, `shopping_items`. In progress for `Пазар`.
4. `recipe_groups`, `recipes`, `recipe_ingredients`, `recipe_months`. Next after `Пазар`.
5. Training schema. Later, after the training UI/data is finalized.

## Open Decisions

These decisions still matter for v1 behavior:

- Should `daily_targets` be a single current row per user, or should we keep history/versioning?
- Should `shopping_items.is_checked` reset automatically when moving to a new week/month, or stay as user state?
- Should recipe ingredients stay as display-only text for v1, or be split into numeric amount/unit/product later for automatic shopping calculation?
- Should `program_months` be fixed to 3 months for v1, or allow more months immediately?

For v1, the recommended choices are:

- One current `daily_targets` row per user.
- Keep `is_checked` as persistent user state.
- Keep recipe ingredients display-oriented for now.
- Seed three months now, but allow more months through the schema.
