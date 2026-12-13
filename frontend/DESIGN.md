# FinSAR AI Design System

The console is a banking compliance workspace, not a terminal. The visual language
borrows from retail/corporate banking portals (ICICI, HDFC) and modern fintech
dashboards (Stripe): calm surfaces, strong navy structure, generous whitespace and
one accent that means "the bank is acting on this".

## Principles

1. **Trust before density.** Every screen answers one question and shows at most
   six visual blocks above the fold.
2. **Evidence is honest.** Numbers come from the API or are clearly labelled
   "Derived". Missing endpoints produce an empty state with an explanation, never
   invented rows.
3. **One accent.** Teal marks the primary affirmative action and live data.
   Semantic green/amber/red are reserved for risk.
4. **Accessible by default.** WCAG AA contrast, visible focus rings, semantic
   tables with captions, labelled form controls and keyboard-operable rows.

## Colour tokens

Colours are HSL CSS variables in `app/globals.css`, exposed through Tailwind
(`hsl(var(--token) / <alpha-value>)`).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--background` | mist `214 42% 97%` | deep navy `218 45% 7%` | App canvas |
| `--foreground` | navy ink `216 52% 13%` | soft white `213 36% 92%` | Body text |
| `--card` | white | `218 38% 10%` | Panels, tables, dialogs |
| `--primary` | deep navy `216 68% 22%` | bright blue `213 84% 66%` | Primary buttons, links |
| `--accent` | teal `174 72% 26%` | teal `172 56% 46%` | The single accent |
| `--success` | `152 62% 30%` | `152 54% 48%` | Low risk, filed, credits |
| `--warning` | `32 88% 34%` | `38 88% 56%` | Medium/high risk, bursts |
| `--destructive` | `0 68% 42%` | `0 72% 58%` | Critical risk, rejection |
| `--info` | `210 82% 40%` | `208 82% 62%` | Informational notices |
| `--sidebar` | navy `216 62% 16%` | near-black navy `219 44% 8%` | Navigation rail |

The sidebar stays navy in both themes so the app keeps a stable banking frame.
Risk colours are never used for decoration.

## Typography

- **Inter** with a system sans-serif stack (`ui-sans-serif`, `system-ui`,
  `-apple-system`, `Segoe UI`). No web-font download is required for the build.
- Base body size is **15px** with 1.55 line-height; dense table text never drops
  below 11px and financial figures are tabular.
- Headings use tight tracking (`tracking-tight`) and balanced wrapping.
- Numeric data uses `font-variant-numeric: tabular-nums` for column alignment.

## Spacing, radius and elevation

- Spacing follows Tailwind's 4px scale with extended `18`, `22`, `30` steps for
  page rhythm. Page sections use `space-y-5`; card padding is `p-5`.
- Radii: `sm` 6px, `md` 8px, `lg` 10px (default), `xl` 14px. Cards and dialogs use
  `rounded-xl`; buttons and inputs use `rounded-md`.
- Shadows are restrained: `shadow-card` for surfaces, `shadow-elevated` for
  dialogs/popovers. No neon glows.

## Components

Local shadcn-style primitives live in `components/ui` and are built on Radix
where behaviour is non-trivial:

- `button` (variants: default, accent, secondary, outline, ghost, destructive,
  success, link; sizes sm/default/lg/icon)
- `card`, `badge`, `table`, `input`, `textarea`, `label`, `checkbox`, `switch`
- `dialog`, `tabs`, `select`, `dropdown-menu`, `tooltip`, `popover`
- `skeleton`, `toast`, `pagination`, `empty-state`, `error-state`, `page-header`
- `risk-badge` / `status-badge` for consistent semantic colour

Domain components:

- `data/data-table` - TanStack Table wrapper with sorting, global filter,
  column visibility, pagination and CSV export.
- `risk/risk-gauge` - SVG score ring with an accessible label.
- `charts/dashboard-charts` - Recharts area, donut, bar and income comparison.
- `network/account-network` - React Flow graph with a radial BFS layout, node
  size by volume, colour by risk, labelled edges and a details panel.
- `investigation/investigation-trail` - SSE-driven vertical agent timeline with
  expandable raw JSON.
- `investigation/narrative-review` - split narrative editor with citation
  linking, word-level diff and evidence panel.

## Layout

- **Auth**: split screen. Navy brand panel (left) with security context, form
  (right) with demo hints and a security notice.
- **App shell**: 240px navy sidebar (hidden below `lg`, opened as an overlay),
  sticky top bar with breadcrumbs, global search, notifications, theme toggle and
  user menu. Content is capped at 1440px.
- Responsive breakpoints: mobile → `sm` (640) → `md` (768) → `lg` (1024, sidebar
  appears) → `xl` (1280, split panels) → `2xl`.
- Tables scroll horizontally inside their card; page bodies never do.

## Theming

Light is the default. `ThemeProvider` writes `dark` on `<html>` and persists the
choice in `localStorage`; an inline head script applies it before paint to avoid
a flash. The toggle is available in the top bar and Settings → Appearance.

## Motion

Motion is functional only: 140-180ms fade/slide on dialogs and toasts, a
shimmer on skeletons and a dash transition on the risk gauge. `prefers-reduced-
motion` is respected by keeping animations short and non-essential.

## Data honesty rules

- The alerts queue is derived from account risk status plus saved
  investigations, with an explicit banner because no alerts API exists.
- Cases and the SAR list come from the browser case journal (real API
  responses), with an explanation of the missing server-side list endpoint.
- Transaction views use the recent feed returned by `/api/aml/accounts`.
- Regulations show only clauses returned with investigations.
- Freeze requests, SAR lifecycle, audit entries, graph data and user
  administration are live API reads.

## Keyboard and screen readers

- `/` or `⌘K` opens global search; `g` then `d/a/c/u/t/n/r/s` navigates.
- Skip link targets `#main-content`.
- Tables include `caption` text (visually hidden where the heading already
  explains the content), sortable headers expose `aria-sort`, and clickable rows
  are focusable with Enter/Space activation.
- Charts expose text summaries or adjacent legends; the risk gauge has a
  `role="img"` label.
