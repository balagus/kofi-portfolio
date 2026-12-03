# Feature inventory for the showcase website

Source: `balagus/taster` (private), `main` as of 2026-08-04. Statuses come from reading the code, plans and completion reports. The app and its tests were not run.

**Status key:** **Ready** = built and reachable in the app · **Partial** = built, with a gap · **Planned** = on the roadmap, not built

## What it is

An offline-first sensory grading web app (installable PWA) for coffee professionals, designed so it can also serve tea, beer and whiskey.

- **Audience:** Q graders, washing-station workers, roasters, baristas, producers
- **Name:** "Sensory Grading Tool" is a placeholder in the code
- **One-line pitch (draft):** Grade fast, with one hand, with no signal. Your data stays yours.

## Headline selling points (all backed by built features)

1. **Works with no internet.** The device is the source of truth. No account or server needed.
2. **Made for one hand.** Large tap targets, sliders, steppers and chips. Typing is never required to complete a grading.
3. **Never lose your place.** Drafts autosave and restore after a reload, lock or crash.
4. **Real cupping sessions.** Timed stages across multiple cups.
5. **Blind tasting.** Neutral cup labels, reveal when you are ready.
6. **Old results stay readable.** Each grading keeps the exact form version it was scored on.
7. **Your data is portable.** One backup file moves everything to another device.

## Features

### Grading

| Feature | Status | Notes |
|---|---|---|
| Single-screen grading flow | Ready | Quick-add a sample while starting |
| Autosave and resume | Ready | Restores the active field position too |
| Input types: intensity scale, hedonic scale, flavour chips (CATA), numeric score, defect counter, single choice, free text | Ready | Plus sections and conditional fields |
| Haptic feedback | Ready | Where the device supports vibration |
| Preset forms: Quick (default), CVA Descriptive, CVA Affective, legacy SCA 100-point | Ready | |
| Photos on a grading | Ready | Compressed to about 1 MB or less, stored on device, included in backups |

### Cupping sessions

| Feature | Status | Notes |
|---|---|---|
| Session runner with multiple cups | Ready | SCA cupping and Quick protocols |
| Count-up and countdown timers, chime, auto-advance | Ready | Timers stay correct after backgrounding or restarting |
| Pause, resume, jump between stages | Ready | |
| Stage-specific fields (hot, warm, cool passes) | Ready | |
| Local blind mode with reveal | Ready | Assign samples up front or link later |

### History and data

| Feature | Status | Notes |
|---|---|---|
| History with search and filters | Ready | Date, form, sample, session |
| View, edit, delete with undo | Ready | |
| Backup and restore to file | Ready | Merges without duplicating |
| Eviction protection and "back up now" nudge | Ready | |
| Installable app, offline start, update prompt | Ready | |
| English and Hungarian | Partial | Some screens and widgets are English only |

### Customisation

| Feature | Status | Notes |
|---|---|---|
| Form editor | Partial | Built and tested, **not yet reachable in the app** |
| Session protocol (stages and timers) editor | Partial | Same as above |
| Automatic form version bumps | Partial | Part of the editor |

### QR and traceability

| Feature | Status | Notes |
|---|---|---|
| Producer and plot QR cards: generate and scan, offline | Partial | Scanning not yet verified with a real phone camera |
| Create a record from an unknown code | Ready | |
| Farm-to-cup lineage (delivery, processing, green lot, roast, brew) | Planned | Data model exists; no linking or trace screens |
| "Trace this cup" view | Planned | Phase 5 |
| Producer claims their own account | Planned | Phase 5 |

### Accounts and sync

| Feature | Status | Notes |
|---|---|---|
| Optional email and password account | Partial | Built; no production hosting yet |
| Multi-device sync with conflict handling | Planned | Phase 2, next up |
| Photo sync | Planned | Phase 2 |
| Free cloud tier: 100 MB and 10,000 synced gradings per month | Planned | Numbers may change after beta |

### Premium and later

| Feature | Status | Phase |
|---|---|---|
| Browse and compare gradings, charts, score trends | Planned | 3 |
| Grader calibration: bias, leniency, scorecards | Planned | 4 |
| CVA Extrinsic form | Planned | 5 |
| Live tasting rooms: shared timer, remote participants, server-enforced blind reveal | Planned | 6 |
| Paper score sheet scanning | Planned | 7 |
| Tea, beer and whiskey presets | Planned | 7 |
| Native apps | Planned | 7 |

## Claims to avoid on the site

- **Speed comparisons** ("faster than paper"): time-to-grade is recorded, but no study with cuppers was run.
- **"Works great on low-end Android":** it is a design goal; on-device measurements are not recorded.
- **"Syncs across devices":** not built. Today it is backup and restore.
- **"Create your own forms":** say "coming soon" until the editor is mounted in the app.
- **SCA or CVA endorsement:** the presets follow their structure; no affiliation is documented.
- **Tea, beer and whiskey support:** the data model is generic, but only coffee presets ship.
