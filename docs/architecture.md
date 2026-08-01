# ShapeForge Architecture Notes

## Current Direction

ShapeForge should use a **hybrid vertical-slice architecture**.

Each main page is also a business feature, so the app should be organized primarily by feature/page. Shared UI primitives, Supabase integration, authentication, sync logic, and the app shell should live outside feature folders.

This keeps feature work local and prevents the project from growing into a few large files with unrelated responsibilities.

## Remaining Pressure Points

The first shell extraction is done, but several files still need to be split:

- `src/App.tsx` - still handles auth, session loading, normalized Supabase loading/writes for multiple pages, login form state, and top-level rendering.
- `src/app/AppShell.tsx` - now owns the logged-in shell, but also owns lazy page loading and all page prop wiring.
- `src/pages/FoodPage.tsx` - contains too many page sections in one file.
- `src/store/useAppState.ts` - contains all domain update actions in one central store.
- `src/styles.css` - contains global styles plus many app/layout/shared styles.

These should be split before much more v1 feature work is added.

## Recommended Structure

```text
src/
  app/
    App.tsx
    AppShell.tsx
    routes.tsx
    providers/
      AuthProvider.tsx
      SyncProvider.tsx

  features/
    food/
      FoodPage.tsx
      food.types.ts
      food.state.ts
      food.seed.ts
      components/
        StartDateSection.tsx
        MeasurementsSection.tsx
        DailyTargetsSection.tsx
        SupplementsSection.tsx
        InfoCardsSection.tsx
      FoodPage.module.css

    regime/
    shopping/
    recipes/
    training/
    contacts/

  shared/
    ui/
      CollapsiblePanel.tsx
      Field.tsx
      EmptyState.tsx
    lib/
      ids.ts
      dates.ts
      validation.ts
    styles/
      globals.css
      tokens.css

  services/
    supabase/
      client.ts
      auth.ts
    planService.ts
    foodService.ts
    shoppingService.ts
```

## AppShell

`src/app/AppShell.tsx` now exists and is the layout wrapper for the logged-in app.

It should continue to own:

- sidebar / bottom navigation
- brand area
- logout button
- topbar
- page title
- edit button placement
- month selector placement
- main content frame

It should **not** keep growing with page-specific prop wiring. The next split should move page rendering into a dedicated file such as:

```text
src/app/AppRoutes.tsx
```

or:

```text
src/app/PageRenderer.tsx
```

After that, `AppShell.tsx` should mostly be layout.

`App.tsx` should continue moving toward only top-level app state:

```text
Do we show login?
Do we show loading?
Do we show the logged-in app shell?
```

## Feature Folder Pattern

Each feature folder should contain the page, local components, feature-specific types, feature-specific state helpers, and feature CSS.

Example for the food plan:

```text
features/food/
  FoodPage.tsx
  food.types.ts
  food.state.ts
  food.seed.ts
  components/
    StartDateSection.tsx
    MeasurementsSection.tsx
    DailyTargetsSection.tsx
    SupplementsSection.tsx
    InfoCardsSection.tsx
  FoodPage.module.css
```

The goal is that future edits to the food page mostly stay inside `features/food/`.

## Shared Code Rules

Use `shared/` only for code used by more than one feature.

Good shared candidates:

- generic UI primitives
- validation helpers
- date helpers
- ID helpers
- global styles and tokens

Avoid moving feature-specific components into `shared/` too early.

## Services Layer

Supabase data access should stay in the feature/domain service layer. The current direction is:

- `src/lib/supabase.ts` - creates the Supabase client.
- `src/services/planService.ts` - `План` data: profile start date, daily targets, measurements, supplements, advice, plan info cards.
- `src/services/foodService.ts` - `Режим` / meal plan data: program months, meal plan days, meal entries.
- `src/services/shoppingService.ts` - `Пазар` data: shopping categories and shopping items.

Recommended next split:

- Extract auth/session handling from `App.tsx`.
- Extract page data-loading effects from `App.tsx` into feature hooks or providers.
- Keep service files focused on database mapping and CRUD, not React state.

## State Direction

For the current v1 phase:

- `app_state` JSON sync is no longer the direction for migrated food pages.
- `План` is DB-driven through normalized Supabase tables.
- `Режим` is DB-driven through normalized Supabase tables.
- `Пазар` is being connected to normalized Supabase tables and is currently in review/fix.
- LocalStorage may remain only as temporary UI/local cache while unmigrated pages still exist.
- Do not add new hardcoded business fallback data for migrated pages.

Current normalized database tables are the production direction for v1 food data.

Known production DB constraint:

- Recipe-to-month assignment should be modeled as many-to-many through `recipe_months`, not as a single `month_id` on `recipes`. One recipe can appear in multiple months, and each month contains many recipes.

## File Size Guidelines

These are practical targets, not strict rules:

- `App.tsx`: under 150 lines.
- Page components: under 200-250 lines.
- Section components: under 150-200 lines.
- Store/state files: split by feature when they pass 250-300 lines.
- Global CSS: only tokens, reset, app shell, and shared primitives.

Feature-specific styles should live beside the feature/page in CSS modules.

## What Not To Do Yet

Avoid these for now:

- Do not add Redux just for this app.
- Do not use `atoms/molecules/organisms`; it adds ceremony without much value here.
- Do not create large barrel files such as broad `index.ts` exports everywhere.
- Do not redesign the app while doing the structure refactor.
- Do not reintroduce `app_state` JSON sync for migrated food pages.
- Do not add hardcoded business fallback data for sections already connected to Supabase.

## Technology Direction

Current stack is still appropriate:

- React
- Vite
- TypeScript
- Supabase
- Vercel

Potential later additions:

- **TanStack Router** if ShapeForge needs real URLs/deep links per page.
- **TanStack Query** if normalized Supabase loading/writes become hard to coordinate manually.
- **Zod** for runtime validation at service boundaries.

## Refactor Order

Remaining refactor order should be structure-only:

1. Extract page rendering from `AppShell.tsx` into `src/app/AppRoutes.tsx` or `src/app/PageRenderer.tsx`.
2. Extract auth/session logic from `App.tsx` into an app provider or service.
3. Extract normalized Supabase page-loading effects from `App.tsx` into feature hooks/providers.
4. Move page components into `features/`.
5. Split `FoodPage.tsx` into section components.
6. Split `useAppState.ts` into feature-oriented state/action helpers.
7. Split global CSS into tokens/global/app-shell/shared styles.

No UI behavior should change during this refactor.

## References

- React state guidance: https://react.dev/learn/managing-state
- React lazy/code splitting: https://react.dev/reference/react/lazy
- Vite environment variables: https://vite.dev/guide/env-and-mode.html
- TanStack Router file-based routing: https://tanstack.com/router/v1/docs/framework/react/routing/file-based-routing
- TanStack Query defaults: https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults
