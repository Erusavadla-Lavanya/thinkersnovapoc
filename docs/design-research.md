# Design research, wireframes and themes

> Covers review items 16, 17 and 18 (first impression, design research, UI as part of done).
> This page records the design after the fact: it documents the research and decisions behind the current UI, which follows the project design PDF (login on page 9). Use it as the starting point for future screens: research → low fidelity → high fidelity → code.

## 1. Research: patterns from comparable HR products

Patterns seen across Keka, Zoho People, greytHR and BambooHR (see [competitive-research.md](competitive-research.md)):

| Pattern | Why it works | Used here |
|---|---|---|
| Left sidebar with role-specific sections, fixed header | Fast switching between modules; users always know where they are | Sidebar 258 px, header 66 px, breadcrumb "Dashboard › Page" |
| Welcome banner with today's key action | Employees mostly come to do one thing (check in, apply for leave) | `HeroBanner` with check-in / apply actions |
| KPI cards at the top of admin dashboards | Admins scan numbers first | `StatCard` row on company and super admin dashboards |
| Tables with status pills | Leave and attendance are status-driven | `StatusPill` (pending / approved / rejected) |
| Centred, narrow login card | Low distraction; trusted look | 460 px card, logo, "Welcome back" |
| Company branding | Companies want their own colours | Theme colour per company, applied to every user |

Accessibility rules: body text 14 px minimum, sufficient contrast on primary buttons, visible focus ring (`.hrms-input:focus`), errors in `role="alert"` banners, icons paired with text.

## 2. Low-fidelity wireframes

### Login
```
┌───────────────────────────────────────────┐
│                  [ LOGO ]                 │
│   ┌───────────────────────────────────┐   │
│   │ Welcome back                      │   │
│   │ Sign in to your HRMS workspace    │   │
│   │ Work email   [✉ ______________ ]  │   │
│   │ Password     [🔒 _____________ ]  │   │
│   │                 Forgot password?  │   │
│   │ [x] Remember my email             │   │
│   │ [        Sign In  →           ]   │   │
│   │ New company? Register workspace   │   │
│   └───────────────────────────────────┘   │
│   New employee? Ask your company admin    │
└───────────────────────────────────────────┘
```

### Company admin dashboard
```
┌──────────┬──────────────────────────────────────────┐
│ LOGO HRMS│ ☰  Dashboard › Overview        (A) Admin │
│──────────│──────────────────────────────────────────│
│ Dashboard│ ┌ Hero: Company Admin · Refresh ───────┐ │
│ Employees│ └──────────────────────────────────────┘ │
│ Attendanc│ [Employees] [Present] [On leave] [Payrl] │
│ Leave    │ ┌ Pending leave ─────┐ ┌ Recent ──────┐  │
│ Payroll  │ │ name  dates  ✓  ✗  │ │ check-ins    │  │
│ Reports  │ └────────────────────┘ └──────────────┘  │
│ Settings │                                          │
│ AI Asst. │                                          │
│ (user) ⎋ │                                          │
└──────────┴──────────────────────────────────────────┘
```

### Employee home
```
┌──────────┬──────────────────────────────────────────┐
│ sidebar  │ ┌ Hero: Good morning, Name ────────────┐ │
│          │ │ [ Check In ]  status: not checked in │ │
│          │ └──────────────────────────────────────┘ │
│          │ ┌ Apply leave ───────┐ ┌ Leave usage ─┐ │
│          │ │ from [ ] to [ ]    │ │ ███░ casual  │ │
│          │ │ type [annual ▾]    │ │ ██░░ sick    │ │
│          │ │ [ Apply → ]        │ └──────────────┘ │
│          │ └────────────────────┘ ┌ History ─────┐ │
│          │                        └──────────────┘ │
└──────────┴──────────────────────────────────────────┘
```

## 3. High fidelity: design system

| Token | Value |
|---|---|
| Font | Inter, sans-serif (overridable per company) |
| Colour accents | CSS variables `--primary-rgb`, `--brand-50 … --brand-950`; Tailwind `primary`, `brand` and `blue-*` map to them (`frontend/tailwind.preset.js`) |
| Neutrals | Tailwind slate scale; borders `var(--border)` |
| Radius | Inputs and buttons 10 px, cards 14 px |
| Layout | Sidebar 258 px, header 66 px, content `min-h-[calc(100vh-66px)]` |
| Components | `components/ui`: `HeroBanner`, `StatCard`, `Panel`, `PageHeader`, `StatusPill`, `Banner`, `tableCls`; classes `hrms-input`, `hrms-btn-primary`, `hrms-card`, `hrms-hero` |

## 4. Three themes

Themes are swatches in Settings → Theme (`SettingsTab.tsx`). Choosing one recolours the whole app for every user of that company (`host/src/theme.ts`).

| Theme | Primary | Secondary | Suits |
|---|---|---|---|
| **Blue** (default) | `#3b82f6` | `#1e3a8a` | Corporate, neutral |
| **Emerald** | `#10b981` | `#065f46` | Healthcare, sustainability, finance |
| **Rose** | `#f43f5e` | `#9f1239` | Retail, consumer brands |

Also available: Indigo (`#6366f1` / `#3730a3`) and Purple (`#a855f7` / `#581c87`).

## 5. UI definition of done (applies to every new screen)

A feature is not done until:

1. Loading, empty and error states exist, and errors appear next to the action that caused them.
2. Buttons show progress ("Creating…") and are disabled while working.
3. It uses `components/ui` and the design tokens; no one-off colours (use `primary` / `brand`).
4. It works at 1280 px and on a narrow window (the sidebar collapses).
5. Text is in plain language and no debug output is left in the browser console.
6. It has been viewed in the browser in at least two themes.
