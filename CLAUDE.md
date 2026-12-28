# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server (port 8080)
npm run build      # Production build
npm run build:dev  # Dev build (for debugging)
npm run lint       # Run ESLint
npm run preview    # Preview production build
npm test           # Unit tests (Vitest, src/test/)
```

## Architecture Overview

**LeanTrack** is a mobile-first Progressive Web App (PWA) for wellness tracking — meals, exercises (with live GPS route and optional Bluetooth heart rate), fasting, water intake, and body measurements — targeted at the Nigerian 7-day diet plan. It is a pure frontend SPA with an optional Supabase backend.

**Stack:** React 18 + TypeScript + Vite (SWC) + Tailwind CSS + shadcn-ui (Radix UI) + React Router v6 + TanStack React Query + Framer Motion + Supabase

**Deployment:** Vercel (all routes rewrite to `/index.html` via `vercel.json`). Also maintained via Lovable.dev which auto-commits changes to Git.

## Key Structural Patterns

### Data Persistence
Primary storage is **browser localStorage** via [src/lib/storage.ts](src/lib/storage.ts). The central type is `UserProgress` which holds all user data: completed meals, exercise logs, water logs, weight logs, fasting history, reminders, and settings. Supabase (`src/integrations/supabase/`) is optional: every call to it must have a fallback, because the app has to work when it can't be reached.

- Read saved data in components with `useStored(read)` ([src/hooks/use-stored.ts](src/hooks/use-stored.ts)); it re-reads after any save, in other tabs, and when a new day starts.
- Days are the user's **local** day. Use [src/lib/date.ts](src/lib/date.ts), never `toISOString().split('T')[0]`.
- Routes, kilometre splits and heart rate live apart from the main data, in `leantrack_workout_details` ([src/lib/workout-details.ts](src/lib/workout-details.ts)), keyed by the workout's `completedAt`. They never leave the device.

### Routing
Routes are defined in [src/App.tsx](src/App.tsx):
- `/` → Home dashboard
- `/meals` → Meal management
- `/recipe/:mealId` → Recipe details
- `/exercises` → Exercise library and past workouts
- `/workout/:id` → One finished workout: route map, splits, heart rate
- `/live` → Full-screen view of the running workout or fast (outside `AppShell`)
- `/progress` → Analytics
- `/profile`, `/settings`, `/install`

### Business Logic
The `src/lib/` directory contains all non-UI logic: diet/exercise data (`dietPlan.ts`, `exercises.ts`), notification scheduling (`notifications.ts`, `push-notifications.ts`, `fasting-notifications.ts`), data export (`export-data.ts`), making a meal plan in the background, whichever page is open (`plan-job.ts`), the built-in meal plan used when the AI planner is unavailable (`local-plan.ts`), and the "I cheated" rules (`violations.ts`, the only copy).

### Component Structure
- `src/components/ui/` — shadcn-ui primitives (do not modify these manually; regenerate via shadcn CLI if needed)
- `src/components/layout/` — `AppShell` (bottom bar on phones, sidebar on desktop), `PageHeader`, `PageBody`, `Section`, `Row`. Every page is built from these; don't invent new headings or spacing.
- `src/components/live/` — the live bar, start sheets and live options
- `src/components/fasting/` — fasting feature components
- `src/components/*.tsx` — feature components (TodayCard, FoodJournal, WaterTracker, RouteMap, WatchDialog, etc.)
- `src/pages/` — page-level components mapped to routes

### Notifications & PWA
The service worker ([src/sw.ts](src/sw.ts)) handles offline capability and push notifications. `vite-plugin-pwa` injects it at build time. Notification logic is split across several files in `src/lib/` by feature domain.

### Live activities
[src/lib/live-engine.ts](src/lib/live-engine.ts) is started once in `App.tsx` and runs workouts and fasts whichever page is open: tray notification and lock-screen text (`timer-notifications.ts`), lock-screen card (`lock-screen.ts`), GPS (`geo-tracker.ts`), heart rate (`watch.ts`), and saving the result once. State is in [src/store/timerStore.ts](src/store/timerStore.ts); time is always worked out from timestamps, never by counting ticks.

iPhones ignore notification tags, so every "update" piles up as another alert. Never re-post a notification without checking `updatesInPlace()`; on iPhone the lock-screen card is the only live display. Text on that card must not contain a running time, because the phone runs that clock itself.

Limits of the web platform, so nobody spends time on them: web apps can't create iPhone Live Activities or Android Live Updates (the lock-screen card uses the media player instead), can't scan for Bluetooth devices without a tap, have no Bluetooth at all on iPhone, and get no GPS while the screen is off.

### Backend
Functions are in `supabase/functions/`, one self-contained `index.ts` each. The database gets migrations from both `supabase/migrations/` and Lovable's `drizzle/migrations/`; read both before changing a policy. Call `supabase.rpc(...)` directly: stored in a variable, it loses its client and always throws. Browsers save their push subscription only through the `save_push_subscription` / `remove_push_subscription` SQL functions. `send-push-notification` accepts only the service role. The scheduled functions can be called by anyone, so they must stay safe to call twice.

### Styling
Tailwind CSS with HSL CSS variables for theming (dark mode via class strategy). Custom animation keyframes defined in [tailwind.config.ts](tailwind.config.ts). Path alias `@` maps to `./src`.

### TypeScript Config
`noImplicitAny: false` and `strictNullChecks: false` — the project uses loose TypeScript settings.
