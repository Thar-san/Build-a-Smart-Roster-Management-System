# RosterFlow — Smart Roster Management System

A browser-based monthly roster planning, generation, validation, and conflict-resolution system built for multi-brand, multi-process operations teams.

Built for the **DataStraw Operations Roster Management Assessment**.

---

## Features

- **Central Operations Database (Full CRUD)**: Manage employees, operational pods, pod leads, brands, process-level operating rules, employee-brand-process allocations, public holidays, and leave/comp-off requests directly in the UI (persisted in `localStorage` with one-click reset).
- **Realistic Staffing Dataset**: Pre-loaded with **34 employees** (4 pod leads + 30 specialists), **4 pods**, **6 processes** (`CS`, `ACC`, `RET`, `NDR`, `OPS`, `VIP`), and **25 brands** — **20 single-resource brands (80%)** and **5 multi-resource brands (20%)** featuring both separate-process and overlapping-process assignments.
- **Process-Level Operating Calendars**: Independently configures `365_DAYS` (includes Sundays & public holidays), `NO_PUBLIC_HOLIDAYS` (daily except public holidays), and `NO_SUN_NO_HOLIDAYS` (Mon–Sat except public holidays) per brand **and** per process, plus day-of-week minimum staffing overrides.
- **Deterministic Constraint-Aware Roster Generator**: Respects approved leaves, public holidays (only granted when *none* of an employee's assigned processes operate on that holiday), weekly-off staggering across multi-employee teams, employee preferences, and optional preservation of manual overrides on regeneration.
- **Hard vs Soft Conflict Detection Engine**:
  - **HARD (Mandatory)**: `SINGLE_RESOURCE_EXPOSED`, `COVERAGE_GAP`, `UNDERSTAFFED`, `MULTI_BRAND_IMPACT`.
  - **SOFT (Preference / Fairness)**: `PREFERENCE_VIOLATION`, `CONSECUTIVE_WORKDAYS` (> 6 days), `UNEVEN_WEEKLY_OFFS`.
- **5 Stakeholder Views**:
  1. **Company-wide**: Full monthly matrix grouped by pod.
  2. **Pod-wise**: Filter by pod and pod lead.
  3. **Brand-wise**: Daily `available / required` coverage matrix per process + assigned team schedules + active temporary backups.
  4. **Process-wise**: Cross-brand daily staffing ratio matrix for each process (`CS`, `ACC`, `RET`, `NDR`, `OPS`, `VIP`).
  5. **Employee-wise**: Monthly calendar view, stats (working days, weekly offs, PH, leaves, comp-offs, max streak), preferences, and schedule flags.
- **Interactive Editing with Live Impact Preview**: Clicking any cell opens a side drawer that previews new hard conflicts and coverage rate delta *before* saving, with one-click backup assignment.
- **Post-Generation Change Impact Simulator ("What-If")**: Includes quick presets (*Single-Resource Brand*, *1 of 3 on Flagship Brand*, *Multi-Brand Employee*) to simulate leave changes, inspect blast radius, apply the change without rebuilding the entire roster, and patch gaps with ranked cross-trained backups.
- **CSV Export & Draft/Publish Workflow**: Export any monthly roster to CSV and track Draft/Published status with an activity audit log.

---

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

No environment variables or backend setup required (pure TypeScript client-side engine with `localStorage` persistence). If deploying to **Vercel** or **Netlify**, simply connect the GitHub repository using the default Vite build (`npm run build`, output directory `dist`).

---

## Sample Data & Assumptions

| Entity | Count | Details |
| --- | --- | --- |
| Operational Pods | 4 | Pod Alpha, Pod Beta, Pod Gamma, Pod Delta (each with a Pod Lead) |
| Employees | 34 | 4 Pod Leads + 30 Operations Specialists |
| Processes | 6 | `CS`, `ACC`, `RET`, `NDR`, `OPS`, `VIP` |
| Brands | 25 | **20 single-resource (80%)**, **5 multi-resource (20%)** |

**Key Assumptions:**
1. **Default weekly off count**: 1 weekly off per employee per week (configurable per employee).
2. **Public holiday rule**: An employee only receives `PUBLIC_HOLIDAY` off if *none* of their assigned brand-processes require coverage on that date.
3. **Labor fairness vs. 365-day single-resource brands**: When a single employee owns a 365-day process, assigning a weekly off necessarily creates a coverage gap. The generator still assigns the lowest-impact weekly off rather than silently scheduling 31 straight working days, and flags a **HARD** `SINGLE_RESOURCE_EXPOSED` conflict with ranked backup suggestions so the operations manager decides how to cover it.
4. **No shift-time modeling yet**: Availability is modeled at daily granularity (work / off / leave / holiday / backup cover).

---

## Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?
The core entities are decoupled in `src/types/roster.ts`:
- `Pod` groups `Employee`s and `Brand`s under a `leadId`.
- `BrandProcessRule` defines the **client's operating calendar** and minimum staffing requirement (including optional day-of-week overrides) for each `(brandId, processId)` pair.
- `Allocation` is a many-to-many join table `(employeeId, brandId, processId)` that decouples *who works on what* from *when the client operates*.
- `RosterEntry` stores an individual employee's daily schedule (`WORK`, `WEEKLY_OFF`, `PUBLIC_HOLIDAY`, `PLANNED_LEAVE`, `COMP_OFF`, `SICK_LEAVE`), while `BackupOverride` layers temporary cross-brand/process cover on top without altering permanent allocations.

This separation cleanly supports single-resource brands, multi-resource brands, shared processes, multi-brand employees, and process-specific operating calendars without duplicating rules.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?
`generateMonthlyRoster` (`src/engine/scheduler.ts`) runs a deterministic 4-pass constraint solver:
1. Lock approved leaves (`PLANNED_LEAVE`, `COMP_OFF`, `SICK_LEAVE`).
2. Optionally preserve manual overrides from a previous draft.
3. Grant `PUBLIC_HOLIDAY` only when none of the employee's assigned processes operate on that date.
4. Assign weekly offs week-by-week (processing shared multi-employee teams first so they stagger cleanly), choosing the lowest-cost day using a penalty function: **hard coverage violation (600–1000)** >> **holiday clash (500)** >> **employee preference / rotation (-50 to +10)** >> **pod lead clustering**.

After generation (and after *every* edit), `validateRoster` (`src/engine/validator.ts`) evaluates every operating `(brandId, processId, date)` cell against required staffing, computes coverage metrics, detects multi-brand blast radius, and separates **HARD** mandatory constraints from **SOFT** preference/fatigue notices.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?
Both are modeled identically through `Allocation` rows — no special-case schema. The difference emerges naturally in the engine and UI:
- **Multi-resource brands** have multiple employees mapped to the same brand (either different processes or overlapping on the same process). The generator processes them first so their weekly offs stagger and coverage stays continuous.
- **Single-resource brands** (`isSingleResourceBrand === true`) have only one unique employee across all their processes. The UI tags them clearly (`Single-Resource`), and when their owner is unavailable on an operating day, the validator classifies the gap specifically as `SINGLE_RESOURCE_EXPOSED` rather than a generic gap.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?
1. The validator creates a `HARD` `SINGLE_RESOURCE_EXPOSED` conflict for every operating process of that brand on that date (plus a `MULTI_BRAND_IMPACT` warning if the employee owns multiple brands).
2. `rankBackupSuggestions` scores all available teammates using: on-duty status (+40), pod lead of same pod (+32) / same pod (+24), cross-trained skill match (+25), lighter brand load (+12/+8), and fewer existing backup duties (-15 each).
3. The ops manager can click **one button** in the Conflict Center, Cell Editor Drawer, or Change Simulator to assign a `BackupOverride` for just that brand, process, and day.

### 5. How does your system handle conflicting requirements or insufficient staffing?
It **never silently generates an invalid roster**. Conflicts are explicitly surfaced with:
- Severity (`HARD` mandatory vs. `SOFT` preference),
- Exact conflict type, date, brand, process, and `available / required` count,
- Human-readable explanation of *why* it occurred (e.g., client 365-day rule vs. public holiday, or mandatory coverage overriding a Sunday preference),
- Ranked, actionable backup recommendations.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?
- **Automated**: Monthly baseline generation, public holiday eligibility checks, weekly-off staggering across multi-employee teams, continuous constraint validation, multi-brand blast-radius detection, and backup candidate ranking.
- **Human-controlled**: Approving/rejecting leave requests, overriding individual cells with live impact preview, deciding which backup employee takes temporary cover (since client context and nuance matter), acknowledging edge-case trade-offs on 365-day single-resource brands, and publishing the final roster.

### 7. If the company doubled its team and brand count, what would you change about your solution?
1. **Backend & Database**: Move from `localStorage` to PostgreSQL (via Supabase/Prisma) with row-level security, audit tables, and optimistic concurrency control for multiple pod leads editing simultaneously.
2. **Incremental Validation**: Instead of re-validating the whole month on every edit, re-compute only the affected `(date, brandId)` slices.
3. **Optimization Solver**: Replace the greedy weekly-off heuristic with a constraint solver (e.g., Google OR-Tools CP-SAT or HiGHS) for globally optimal fairness across 70+ employees and 50+ brands.
4. **Pagination & Virtualization**: Virtualize rows in the Company-wide grid so rendering stays 60fps.

### 8. If you had one additional week to work on this, what would you improve first?
1. **Automated unit tests** (Vitest) covering every scheduling invariant, holiday rule, and multi-brand blast radius edge case.
2. **Shift-level scheduling** (morning/evening/night overlaps and incompatible shift detection) plus automated comp-off accrual when employees work on Sundays or public holidays.
3. **Pod Lead Approval Workflow & Notifications**: Let pod leads approve their pod's slice and automatically notify backups/employees when a published roster changes.
4. **Google Sheets / Excel export** with conditional formatting matching the UI color codes.

---

## Architecture Overview

```
src/
├── types/roster.ts           # Core normalized data model
├── data/seed.ts              # 34 employees, 4 pods, 6 processes, 25 brands (80% single / 20% multi)
├── engine/
│   ├── calendar.ts           # Operating calendar rules, date & week utilities
│   ├── scheduler.ts          # Deterministic monthly roster generator
│   ├── validator.ts          # Hard/Soft constraint checker & backup ranker
│   └── changeHandler.ts      # Post-generation simulator & CSV exporter
├── components/
│   ├── DashboardView.tsx     # KPIs, Conflict Center, Pod health, Audit log
│   ├── RosterWorkspace.tsx   # Company, Pod, Brand, Process & Employee views
│   ├── ChangeSimulatorView.tsx # What-if simulator with presets & blast radius
│   ├── ManageDataView.tsx    # CRUD for employees, brands, rules, allocations, holidays & leaves
│   ├── CellEditorDrawer.tsx  # Inline cell editor with live impact preview
│   └── statusStyles.ts       # Shared status badges & colors
└── App.tsx                   # State management, localStorage persistence & shell
```
