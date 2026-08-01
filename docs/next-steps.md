# Next Steps

## Goal

Move ShapeForge page by page from local/hardcoded business data to normalized Supabase tables.

Rules for the migration:

- Do not reintroduce `app_state`.
- Do not add hardcoded business fallback data for migrated pages.
- Keep UI/content in Bulgarian.
- Keep code, services, table names and column names in English.
- Use normal per-row CRUD, not replace-all writes, unless there is a deliberate documented reason.
- Keep localStorage only as temporary UI/cache support while unmigrated pages still exist.

## Current Status

- [x] Supabase production schema migration was applied manually through SQL Editor.
- [x] Required `grant` permissions for `authenticated` users were added to the schema migration.
- [x] Private seed SQL was executed manually through SQL Editor.
- [x] Initial food, regime, shopping and recipe data was seeded for the first user.
- [x] Initial data can be seeded for additional users by running `public.seed_shape_forge_initial_data_for_user(user_id)`.
- [x] `План` reads/writes normalized Supabase tables.
- [x] `Режим` reads/writes normalized Supabase tables.
- [x] `Пазар` reads/writes normalized Supabase tables.
- [ ] `Рецепти` still uses local/hardcoded app data.
- [ ] `Контакти` still uses local/hardcoded app data.
- [ ] `Тренировки` still uses local/hardcoded app data and needs its own schema later.

## Completed Supabase Integrations

### План

- [x] Read/write `profiles.plan_start_date`.
- [x] Read/write `daily_targets`.
- [x] Read/write `body_measurements`.
- [x] Read/write `supplements`.
- [x] Read/write `advice_items`.
- [x] Read/write `plan_info_cards` for:
  - `eating_out`
  - `macros`
  - `general_info`
- [x] Removed hardcoded Plan business fallback data from `src/data.ts`.
- [x] Replaced silent Supabase load failures with visible `syncError` diagnostics.
- [x] Fixed parallel DB load state merging with `mergeState`.

### Режим

- [x] Read from `program_months`.
- [x] Read from `meal_plan_days`.
- [x] Read/write `meal_plan_entries`.
- [x] Removed hardcoded Regime business fallback data from `src/data.ts`.
- [x] Preserved current month dropdown and day-box UI.
- [x] Added initial month/day auto-selection from `profiles.plan_start_date`.
- [x] Verified data loads correctly in production.

### Пазар

Connected to:

- `shopping_categories`
- `shopping_items`

- [x] Read shopping categories from `shopping_categories`.
- [x] Read shopping items from `shopping_items`.
- [x] Add shopping items with the final Supabase `id` and `categoryId`.
- [x] Edit item name, quantity, checked state and category.
- [x] Delete shopping items.
- [x] Removed hardcoded Shopping business fallback data from `src/data.ts`.
- [x] Moved Supabase client to `src/clients/supabase.ts`.
- [x] Run `npm run build`.
- [ ] Apply the shopping category color correction to already seeded production data:

```sql
update public.shopping_categories
set color_key = case slug
  when 'produce' then 'green'
  when 'protein' then 'red'
  when 'dairy' then 'blue'
  when 'grains_legumes_nuts_seeds' then 'orange'
  when 'other' then 'purple'
  else color_key
end;
```

- [ ] Test on production after deploy.
- [ ] Verify item checkbox syncs between two devices.
- [ ] Verify add/update/delete syncs between two devices.

## Next

### Рецепти

- [ ] Create/connect `recipesService.ts`.
- [ ] Read from `recipe_groups`.
- [ ] Read from `recipes`.
- [ ] Read from `recipe_ingredients`.
- [ ] Read from `recipe_months`.
- [ ] Add month filtering from `program_months`.
- [ ] Write recipe edits back to Supabase with normal CRUD.
- [ ] Verify one recipe can belong to multiple months.
- [ ] Remove hardcoded recipe business fallback data from `src/data.ts`.

### Контакти

- [ ] Decide whether contacts belong in `profiles` or a separate `contacts` table.
- [ ] Add schema/migration if needed.
- [ ] Connect Contacts page to Supabase.
- [ ] Remove hardcoded contacts fallback after DB connection is verified.

### Тренировки

- [ ] Finish v1 Training UI/data requirements.
- [ ] Design training database schema separately from food/meal-plan data.
- [ ] Add migration and seed data.
- [ ] Connect Training page to Supabase.
- [ ] Verify exercise picture/video links on mobile.

## Later Cleanup

- [ ] Remove remaining unused legacy fields such as old `macros` if no longer needed.
- [ ] Split `App.tsx` data-loading effects into feature hooks/providers.
- [ ] Split `useAppState.ts` into feature-oriented state/action helpers.
- [ ] Extract page rendering from `AppShell.tsx`.
- [ ] Split `FoodPage.tsx` into section components.
- [ ] Add a clear local cache/version strategy for mobile PWA updates.
