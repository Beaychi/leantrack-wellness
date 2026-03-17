

# LeanTrack - System Architecture & Design

## Overview

LeanTrack is a **Progressive Web App (PWA)** for wellness tracking, built with React + TypeScript + Vite, using Lovable Cloud for backend services. It operates primarily as a **client-first app** with localStorage for core data and cloud services for notifications, AI features, and media storage.

---

## Application Structure

```text
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND (React PWA)               │
│                                                         │
│  Pages:                                                 │
│  ┌──────┐ ┌──────┐ ┌──────────┐ ┌────────┐ ┌────────┐  │
│  │ Home │ │Meals │ │Exercises │ │Progress│ │Profile │  │
│  └──────┘ └──────┘ └──────────┘ └────────┘ └────────┘  │
│  ┌────────┐ ┌───────────────┐ ┌─────────┐              │
│  │Settings│ │ RecipeDetails │ │ Install │              │
│  └────────┘ └───────────────┘ └─────────┘              │
│                                                         │
│  Core Components:                                       │
│  - CalorieDashboard    - MealCard / DynamicMealCard     │
│  - WaterTracker        - WeightTracker                  │
│  - ExerciseCard/Timer  - MeasurementsTracker            │
│  - FastingPortal/Timer - FloatingTimerWidget            │
│  - FoodPhotoCapture    - FoodJournal                    │
│  - MealPlanQuestionnaire - Registration/Onboarding      │
│  - BMICalculator       - NotificationPrompt             │
│                                                         │
│  Navigation: BottomNav (5 tabs)                         │
└────────────────┬────────────────────────────────────────┘
                 │
     ┌───────────┴───────────┐
     │                       │
     ▼                       ▼
┌──────────┐        ┌──────────────────┐
│localStorage│      │  Lovable Cloud   │
│ (Primary) │        │   (Backend)      │
└──────────┘        └──────────────────┘
```

---

## Data Layer

### localStorage (Primary Storage)
All core user data lives in localStorage under a single key, including:
- **User profile**: name, age, height, weight, goals
- **Meal tracking**: completed meals, alternative meals, cheat logs
- **Water logs**: daily glass counts
- **Weight logs**: historical weight entries
- **Exercise logs**: completed exercises with duration
- **Measurements**: waist, hips, thighs, arms, chest
- **Calorie goals**: daily targets for calories and macros
- **Fasting sessions**: protocol, start/end times
- **Settings**: notifications, sounds, reminders, theme

### Lovable Cloud (Database)

| Table | Purpose |
|-------|---------|
| `push_subscriptions` | Web Push endpoints (endpoint, p256dh, auth keys) |
| `notification_settings` | Per-device alarm schedules, sounds, timezone |
| `email_subscriptions` | Weekly/monthly email report preferences |
| `food_entries` | AI-analyzed meal photos with nutrition data |

### Lovable Cloud (Storage)
- **`food-photos` bucket** (public): Stores meal photos uploaded via camera

---

## Backend Functions

```text
┌─────────────────────────────────────────────┐
│           Edge Functions (8 total)           │
├─────────────────────────────────────────────┤
│                                             │
│  AI-Powered:                                │
│  ├─ analyze-food        → Gemini AI food    │
│  │                        photo analysis    │
│  └─ generate-meal-plan  → AI personalized   │
│                           7-day meal plans  │
│                                             │
│  Notifications:                             │
│  ├─ send-push-notification → Single push    │
│  └─ send-scheduled-notifications → Cron     │
│       (runs every minute via pg_cron)       │
│                                             │
│  Email Reports:                             │
│  ├─ send-email-report        → On-demand    │
│  ├─ send-scheduled-reports   → Cron weekly  │
│  ├─ send-meal-plan-email     → Meal plan    │
│  └─ unsubscribe-email        → Opt-out      │
│                                             │
└─────────────────────────────────────────────┘
```

---

## Notification System

```text
┌──────────────────────────────────────────────────┐
│              Notification Architecture           │
│                                                  │
│  Scheduled (Background):                         │
│  pg_cron (every 1 min)                           │
│    → send-scheduled-notifications                │
│    → checks notification_settings table          │
│    → converts UTC to user timezone               │
│    → sends Web Push via VAPID keys               │
│                                                  │
│  Event-Driven (Foreground):                      │
│  push-events.ts                                  │
│    → fasting complete, exercise done,            │
│      water goal, streaks, weight milestones      │
│    → calls send-push-notification edge function  │
│                                                  │
│  Live Timer Notifications:                       │
│  timer-notifications.ts                          │
│    → Updates single persistent notification      │
│    → Every 3s (exercise) / 5s (fasting)          │
│    → Silent updates (no re-alert)                │
│    → Pause/Stop action buttons                   │
│    → Service Worker handles action clicks        │
│                                                  │
│  Floating Widget:                                │
│  FloatingTimerWidget.tsx                          │
│    → In-app circular progress timer              │
│    → Pause/Stop controls                         │
│    → Syncs with active-timer.ts state            │
└──────────────────────────────────────────────────┘
```

---

## PWA Architecture

- **Strategy**: `injectManifest` with custom service worker (`src/sw.ts`)
- **Precaching**: Workbox handles static assets
- **Routing**: SPA fallback to `index.html` for all navigation
- **Push**: Service worker listens for push events and notification actions
- **Timer actions**: SW posts messages back to app for pause/cancel

---

## Meal Plan Flow

```text
User opens Meals page
  → MealPlanQuestionnaire (5 steps)
     1. Diet preference
     2. Food source (cook/buy/mix)
     3. Cooking skill level
     4. Budget level
     5. Prep time preference
  → generate-meal-plan edge function
     → AI generates 7-day plan with fruit/veggie sides
  → Stored in localStorage
  → Displayed as meal cards with recipe details
```

---

## Feature Inventory

| Feature | Status | Storage |
|---------|--------|---------|
| Calorie & Macro Dashboard | Done | localStorage |
| Body Measurements Tracker | Done | localStorage |
| Photo Food Journal + AI Analysis | Done | Cloud DB + Storage |
| AI-Generated Meal Plans | Done | localStorage |
| Meal Plan Questionnaire | Done | In-memory → API |
| Intermittent Fasting Timer | Done | localStorage |
| Exercise Timer with Notifications | Done | localStorage |
| Live Timer Notifications | Done | Service Worker |
| Floating Timer Widget | Done | In-memory state |
| Push Notifications (Scheduled) | Done | Cloud DB |
| Email Reports | Done | Cloud DB |
| Weight Tracking | Done | localStorage |
| Water Tracking | Done | localStorage |
| Dark/Light Theme | Done | System/localStorage |
| PWA Install Support | Done | Service Worker |
| Weekly AI Insights | Planned | -- |
| Social/Buddy System | Planned | -- |
| Customizable Meal Swaps | Planned | -- |
| Workout Video Demos | Planned | -- |

---

## Security Notes

- No user authentication system (anonymous/device-based)
- Cloud tables use public RLS policies (no auth required)
- Push subscriptions identified by browser endpoint
- Food entries linked by optional `device_id`

