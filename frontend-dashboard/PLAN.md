# Career Radar — Dark Minimalist Command Center Redesign Plan

## Visual Direction
- **Preset**: `obsidian-precision` / `tactical-hud` hybrid — dark, high-contrast, monospaced metrics
- **Palette**:
  - Canvas: `#09090B` (near-black)
  - Surface: `#111113` (elevated panels)
  - Border: `rgba(255,255,255,0.08)` (hairline)
  - Hover: `rgba(255,255,255,0.03)`
  - Accent: `#10B981` (emerald) — sparing: active pills, primary CTAs, ≥80% match badge
  - Muted: `rgba(255,255,255,0.35)` secondary text
  - Danger: `#F43F5E` (rose) — destructive actions only
- **Typography**:
  - UI: `Plus Jakarta Sans` (variable, 400/500/600/700)
  - Mono: `JetBrains Mono` (tabular-nums) — match_score, email_hrd, subject, work_mode, source channel
- **Depth**: 3-level surfaces (canvas → surface → elevated), 1px borders, subtle top highlight on elevated

## Architecture
- Single `index.html` (static, Tailwind CDN, no build step)
- Single `js/app.js` (vanilla ES modules pattern, all GAS logic preserved)
- `css/styles.css` for custom utilities (scrollbar, canvas texture, focus rings, skeletons, toasts)

## Layout Structure
```
┌─────────────────────────────────────────────────────────────────────┐
│ Top Bar: Logo | Sync Status | Stats (Total / High / Applied / Users) │
│           [Sync] [Users] [Sources] [Config]                          │
├─────────────────────────────────────────────────────────────────────┤
│ Pipeline Tabs: [Semua (N)] [Baru (N)] [Sudah Dilamar (N)] [Diabaikan (N)] │
├──────────────────────────┬──────────────────────────────────────────┤
│                          │                                          │
│  LEFT (40%)              │  RIGHT (60%) — Sticky Detail Panel       │
│  ┌────────────────────┐  │  ┌────────────────────────────────────┐  │
│  │ Search (/ focus)   │  │  │ Selected Job Detail                │  │
│  │ Filter: User       │  │  │ • Match Score (mono, large)        │  │
│  │ Filter: Work Mode  │  │  │ • Match Reason                     │  │
│  │ Filter: Sort       │  │  │ • Requirements                     │  │
│  ├────────────────────┤  │  │ • Location / Source / Work Mode    │  │
│  │ Job List (dense)   │  │  │ • Email HRD (mono, copyable)       │  │
│  │ - Title / Company  │  │  │ • Auto mailto: subject             │  │
│  │ - Badges (score,   │  │  │ • Actions: [Kirim Email] [Salin]   │  │
│  │   mode, exp, flag) │  │  │   [Buka Post] [Status Dropdown]    │  │
│  │ - Click → select   │  │  └────────────────────────────────────┘  │
│  │ - Empty/Loading    │  │                                          │
│  └────────────────────┘  │                                          │
│                          │                                          │
└──────────────────────────┴──────────────────────────────────────────┘
```
- **Desktop (≥1024px)**: Split view, right panel sticky `top-16`, `max-h-[calc(100vh-4rem)]`, `overflow-y-auto`
- **Mobile (<1024px)**: List full-width; click opens bottom sheet drawer (backdrop blur, drag handle)

## Components & States
| Component | Loading | Empty | Error |
|-----------|---------|-------|-------|
| Job List | Skeleton rows (3-5) | "Tidak ada loker" + illustration | Toast + retry |
| Detail Panel | Skeleton cards | "Pilih loker dari daftar" | — |
| Sync | Spinner in button + top bar pulse | — | Toast + status pill red |
| Modals | — | — | Inline field errors |

## Micro-interactions
- **Keyboard**: `/` focuses search, `Esc` closes modal/drawer, `↑/↓` navigates list (future)
- **Toast**: Slide-up from bottom-right, 3s auto-dismiss, action button if needed
- **Skeleton**: Shimmer `rgba(255,255,255,0.04) → rgba(255,255,255,0.08)`
- **Selection**: Left list item gets `bg-white/[0.03] border-l-2 border-emerald-500`
- **Hover**: Subtle `bg-white/[0.03]` on list rows, buttons

## Modals (Config, Users, Sources)
- Backdrop: `bg-black/60 backdrop-blur-sm`
- Panel: `bg-[#111113] border border-white/[0.08] rounded-2xl`
- Inputs: `bg-[#09090B] border border-white/[0.1] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30`
- Labels: `text-xs text-white/50 mb-1.5 block`
- Close: `text-white/40 hover:text-white transition`

## Data Flow (Preserved 100%)
- `STORAGE_KEYS` → `career_radar_gas_url`, `career_radar_gas_token`
- `GET ?token=...` + `POST` with `Content-Type: text/plain;charset=utf-8`
- Actions: `update_job_status`, `add_user`, `toggle_user`, `add_source`
- `ROLE_PRESETS` (5 presets unchanged)
- Fields: `match_score`, `match_reason`, `work_mode`, `experience_level`, `apply_channel`, `post_url`, `must_keywords`, `work_mode_filter`, `min_match_score`

## Implementation Phases
1. **CSS Foundation** — design tokens, scrollbar, canvas texture, skeletons, toasts, focus rings
2. **HTML Structure** — semantic markup, split view, pipeline tabs, modals, drawer
3. **JS Engine** — state, rendering, selection, drawer, toasts, keyboard shortcuts, all GAS logic
4. **Polish** — microcopy, empty/loading states, responsive breakpoints, verification

## Verification Checklist
- [ ] GitHub Pages ready (static, no build)
- [ ] All existing GAS calls work identically
- [ ] Mobile drawer opens/closes correctly
- [ ] Toast appears on copy/save/status change
- [ ] Skeleton shows during sync
- [ ] Pipeline tabs filter + show live counts
- [ ] Keyboard `/` focuses search
- [ ] Fonts load (Plus Jakarta Sans, JetBrains Mono)
- [ ] No console errors
- [ ] Lighthouse: Performance ≥90, Accessibility ≥95, Best Practices ≥95