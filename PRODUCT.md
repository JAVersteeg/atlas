# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

One user: the owner, who builds Atlas for their own use. Non-commercial; nobody else will use it. They track fitness, health, habits, gym sessions and endurance sports (running, cycling, swimming, triathlon), plus tennis and golf, and currently spreads that across several apps.

## Product Purpose

Atlas is a personal life tracker that replaces the separate apps the owner uses today with one app. Success means an old app gets uninstalled because Atlas does its job: Loop Habit Tracker (habits), FitNotes (gym sessions), Garmin Connect for looking at health and fitness data, Notion (todos), and later the email client, Google Calendar viewing, Google Drive and Immich browsing.

## Positioning

Built around one person's actual routines and data sources, not a general audience. It combines sources no single commercial app joins (Garmin health data, habits, gym logs, sports, email and todos) on the owner's own self-hosted backend.

## Operating Context

Four moments of use, all on the phone:

- **Morning check-in:** a glance at sleep, recovery and readiness to decide how hard to train.
- **Quick habit ticks:** a few seconds during the day or evening to check off habits.
- **Logging in the gym:** entering sets and weights between sets, phone in one hand.
- **Weekly review:** sitting down to look at trends across fitness, habits and sport.

Primary device: the owner's Android phone (OnePlus LE2113). iOS builds also exist.

## Capabilities and Constraints

- Sections: Dashboard (Garmin health and fitness), Gewoontes (habits), Fitness (gym sessions), Sport (activities; training plans or a link to Stride), Meer (email, agenda, notes and todos, Drive, photos and travel; later).
- Data sources: Garmin Health and Activity API (own developer app; history via API backfill, then live pushes); one-off CSV imports from Loop Habit Tracker and FitNotes, after which Atlas tracks habits and gym sessions itself; a Notion import for todos (planned); IMAP email on Vimexx (planned).
- Backend: self-hosted Supabase on a Windows mini-PC, reached only over Tailscale. No login, by design.
- All user-facing copy is Dutch. Code is English.
- Expo / React Native; native builds via EAS or locally from `C:\A`.
- Undecided: whether Schema's is its own plan builder or a link to Stride; whether todos get a tab or live under Dashboard and Meer; reminder defaults.

## Brand Commitments

- Name: Atlas.
- Look modelled on Stride (the owner's running-coach app) so the owner's apps feel related.
- Palette chosen by the owner on 2026-11-27: Midnight & gold (`src/theme/palette.ts`).
- No logo yet; colour schemes were explored, logo still to be designed.

## Evidence on Hand

- Habit history: `assets/exports/Loop Habits CSV 2026-12-20/` (30 habits, yes/no and numeric).
- Gym history: `FitNotes_Export.csv` (2018-12 to 2026-11).
- Both are personal health data and gitignored because the repository is public. Never commit them or fixtures with real values.
- No Garmin data in the app yet; nothing about the owner's metrics may be invented as if real.

## Product Principles

- **Faster than the old app.** A feature only replaces an app if it is quicker to use than that app; otherwise it hasn't earned the replacement.
- **Insight over raw data.** Show what the numbers mean (trends, comparisons, direction) before the tables of values.
- **One place, not more apps.** Fold a need into Atlas rather than keep a separate app, even when Atlas's version is simpler.
