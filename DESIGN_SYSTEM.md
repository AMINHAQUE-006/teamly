# Teamly design system

## Philosophy and boundaries

Plan together. Work better. Scandinavian premium means warm surfaces, quiet borders, editorial hierarchy, botanical accents and generous space. This phase establishes foundations and a development showcase. Dashboard layouts, workflows, authentication, APIs, database and permissions are unchanged. The existing user edit to `Shell.js` was preserved.

## Audit and reference analysis

Installed architecture: Next.js 16.5.1, React 19.2.4, Tailwind 4.2.x CSS-first configuration, shadcn new-york JavaScript/RSC components, Radix primitives, CVA variants, Lucide icons and `cn()` using clsx/tailwind-merge. `components.json` previously referenced a nonexistent Tailwind configuration; it now uses the CSS-first empty config entry. No dependency or framework migration was needed.

The supplied `teamly-premium.html` is a visual reference, not application instructions. Its paper is #F5F4ED, porcelain #FFFEFA, soft olive #DCE5C8, forest #303C2B, botanical #8EAA72, ink #252B22, line #E7E7DD. It uses 14px body text, 32?55px editorial headings, 19px section headings, 40?82px metrics, 12px buttons, 22px cards, 24px dialogs and 26px floating navigation. Sections use 16px gaps and 22px card padding. Tables have quiet horizontal separators; menus are olive on selection. Motion is restrained. Its responsive breakpoints are 1150, 850 and 450px. We translate these principles into the existing Tailwind breakpoints rather than copying the dashboard layout or its JavaScript.

Existing inconsistencies: default zinc tokens, saturated success color, Arial override in a utilities layer, hardcoded red/yellow feedback, an unmounted next-themes dependency, and independently styled feature surfaces. Colors, radii and elevation now share central tokens. The existing Arial/Helvetica/system font-loading architecture is retained; no remote fonts or new weights are downloaded. This differs from the reference's declared Inter family and avoids an unnecessary font dependency.

## Theme and semantic color tokens

`src/styles/globals.css` is the source of truth. HSL channel values preserve existing shadcn compatibility; Tailwind 4 `@theme inline` exposes semantic utilities and allows nested aliases to resolve in both themes. Use `bg-card`, `text-foreground`, `bg-warning-background`, `text-warning`, etc.; never copy a hex color into a reusable component. `--sidebar-background` remains a compatibility alias for `--sidebar`.

| Token | Light HSL channels / alias | Dark HSL channels / alias |
| --- | --- | --- |
| `background` | `52.50 28.57% 94.51%` | `111.43 12.73% 10.78%` |
| `foreground` | `100.00 11.69% 15.10%` | `66.67 24.32% 92.75%` |
| `card` | `48.00 100.00% 99.02%` | `103.64 14.29% 15.10%` |
| `card-foreground` | `100.00 11.69% 15.10%` | `66.67 24.32% 92.75%` |
| `popover` | `48.00 100.00% 99.02%` | `101.54 13.98% 18.24%` |
| `popover-foreground` | `100.00 11.69% 15.10%` | `66.67 24.32% 92.75%` |
| `primary` | `102.35 16.50% 20.20%` | `78.62 35.80% 84.12%` |
| `primary-foreground` | `48.00 100.00% 99.02%` | `100.00 18.99% 15.49%` |
| `secondary` | `78.62 35.80% 84.12%` | `95.45 19.30% 22.35%` |
| `secondary-foreground` | `102.35 16.50% 20.20%` | `80.00 33.33% 89.41%` |
| `muted` | `60.00 20.93% 91.57%` | `101.54 13.98% 18.24%` |
| `muted-foreground` | `90.00 7.14% 38.43%` | `88.24 10.69% 68.82%` |
| `accent` | `78.00 31.25% 87.45%` | `95.45 19.30% 22.35%` |
| `accent-foreground` | `102.35 16.50% 20.20%` | `77.14 33.33% 91.76%` |
| `destructive` | `10.34 41.63% 40.98%` | `15.41 50.68% 71.37%` |
| `destructive-foreground` | `48.00 100.00% 99.02%` | `15.56 36.99% 14.31%` |
| `border` | `65.00 17.14% 86.27%` | `96.67 13.43% 26.27%` |
| `input` | `88.57 8.37% 49.22%` | `92.31 10.24% 49.80%` |
| `ring` | `85.88 26.15% 38.24%` | `83.79 33.72% 66.27%` |
| `surface-elevated` | `48.00 100.00% 99.02%` | `101.54 13.98% 18.24%` |
| `surface-subtle` | `66.67 24.32% 92.75%` | `102.00 14.71% 13.33%` |
| `surface-inverse` | `102.35 16.50% 20.20%` | `78.62 35.80% 84.12%` |
| `surface-inverse-foreground` | `52.50 28.57% 94.51%` | `100.00 18.99% 15.49%` |
| `botanical` | `90.00 24.78% 55.69%` | `87.86 31.46% 65.10%` |
| `success` | `95.12 27.89% 28.82%` | `88.75 36.92% 74.51%` |
| `success-background` | `82.86 34.43% 88.04%` | `100.80 25.25% 19.41%` |
| `success-border` | `87.27 27.73% 76.67%` | `97.67 25.15% 33.53%` |
| `warning` | `38.62 60.84% 28.04%` | `38.78 64.06% 74.90%` |
| `warning-background` | `40.00 56.25% 87.45%` | `40.00 34.74% 18.63%` |
| `warning-border` | `38.71 44.29% 72.55%` | `37.89 32.20% 34.71%` |
| `error` | `10.98 41.41% 38.82%` | `13.91 65.71% 79.41%` |
| `error-background` | `15.56 50.94% 89.61%` | `14.00 28.30% 20.78%` |
| `error-border` | `15.85 45.30% 77.06%` | `14.00 28.85% 40.78%` |
| `info` | `192.94 32.08% 31.18%` | `190.50 35.09% 77.65%` |
| `info-background` | `185.00 24.00% 90.20%` | `192.86 26.92% 20.39%` |
| `info-border` | `187.50 21.05% 77.65%` | `192.86 21.87% 37.65%` |
| `neutral` | `95.00 6.32% 37.25%` | `88.00 12.40% 76.27%` |
| `neutral-background` | `73.33 20.93% 91.57%` | `96.92 13.13% 19.41%` |
| `neutral-border` | `77.14 15.22% 81.96%` | `91.43 12.00% 34.31%` |
| `chart-1` | `90.61 21.21% 45.29%` | `87.86 31.46% 65.10%` |
| `chart-2` | `102.35 16.50% 20.20%` | `78.62 35.80% 84.12%` |
| `chart-3` | `82.86 22.34% 63.14%` | `92.00 18.99% 46.47%` |
| `chart-4` | `35.33 36.00% 49.02%` | `36.98 48.86% 65.49%` |
| `chart-5` | `13.57 33.87% 48.63%` | `16.63 50.30% 67.65%` |
| `overlay` | `111.43 11.48% 11.96%` | `110.00 30.00% 3.92%` |
| `sidebar` | `var(--card)` | `var(--card)` |
| `sidebar-background` | `var(--card)` | `var(--card)` |
| `sidebar-foreground` | `var(--foreground)` | `var(--foreground)` |
| `sidebar-primary` | `var(--primary)` | `var(--primary)` |
| `sidebar-primary-foreground` | `var(--primary-foreground)` | `var(--primary-foreground)` |
| `sidebar-accent` | `var(--secondary)` | `var(--secondary)` |
| `sidebar-accent-foreground` | `var(--secondary-foreground)` | `var(--secondary-foreground)` |
| `sidebar-border` | `var(--border)` | `var(--border)` |
| `sidebar-ring` | `var(--ring)` | `var(--ring)` |
| `available` | `var(--success)` | `var(--success)` |
| `available-foreground` | `var(--success)` | `var(--success)` |
| `available-background` | `var(--success-background)` | `var(--success-background)` |
| `available-border` | `var(--success-border)` | `var(--success-border)` |
| `on-leave` | `var(--info)` | `var(--info)` |
| `on-leave-foreground` | `var(--info)` | `var(--info)` |
| `on-leave-background` | `var(--info-background)` | `var(--info-background)` |
| `on-leave-border` | `var(--info-border)` | `var(--info-border)` |
| `pending` | `var(--warning)` | `var(--warning)` |
| `pending-foreground` | `var(--warning)` | `var(--warning)` |
| `pending-background` | `var(--warning-background)` | `var(--warning-background)` |
| `pending-border` | `var(--warning-border)` | `var(--warning-border)` |
| `approved` | `var(--success)` | `var(--success)` |
| `approved-foreground` | `var(--success)` | `var(--success)` |
| `approved-background` | `var(--success-background)` | `var(--success-background)` |
| `approved-border` | `var(--success-border)` | `var(--success-border)` |
| `rejected` | `var(--error)` | `var(--error)` |
| `rejected-foreground` | `var(--error)` | `var(--error)` |
| `rejected-background` | `var(--error-background)` | `var(--error-background)` |
| `rejected-border` | `var(--error-border)` | `var(--error-border)` |
| `cancelled` | `var(--neutral)` | `var(--neutral)` |
| `cancelled-foreground` | `var(--neutral)` | `var(--neutral)` |
| `cancelled-background` | `var(--neutral-background)` | `var(--neutral-background)` |
| `cancelled-border` | `var(--neutral-border)` | `var(--neutral-border)` |
| `staffing-conflict` | `var(--warning)` | `var(--warning)` |
| `staffing-conflict-foreground` | `var(--warning)` | `var(--warning)` |
| `staffing-conflict-background` | `var(--warning-background)` | `var(--warning-background)` |
| `staffing-conflict-border` | `var(--warning-border)` | `var(--warning-border)` |
| `staffing-critical` | `var(--error)` | `var(--error)` |
| `staffing-critical-foreground` | `var(--error)` | `var(--error)` |
| `staffing-critical-background` | `var(--error-background)` | `var(--error-background)` |
| `staffing-critical-border` | `var(--error-border)` | `var(--error-border)` |
| `success-foreground` | `var(--success)` | `var(--success)` |
| `warning-foreground` | `var(--warning)` | `var(--warning)` |
| `error-foreground` | `var(--error)` | `var(--error)` |
| `info-foreground` | `var(--info)` | `var(--info)` |
| `neutral-foreground` | `var(--neutral)` | `var(--neutral)` |

Input borders in both themes and light chart bars are slightly deeper than the reference for non-text contrast. The botanical brand swatch remains unchanged. Domain aliases map available/approved to success, pending/staffing conflict to warning, rejected/critical staffing to error, cancelled to neutral and on-leave to information. Labels always accompany status color.

## Typography, spacing, radius and elevation

Use `type-display` for expressive headings (fluid 40?56px, 1.05 line-height, -0.055em tracking); `type-page` for 30?36px titles; `type-section` for 20px sections; `type-metric` for tabular 48px values; `type-eyebrow` for 12px uppercase navigation/group labels; `type-caption` for 12px supporting text. Body is 14?16px depending on context. Labels and table headings remain compact and readable. Large titles and metrics use weight 500; section/card headings use 600.

Follow Tailwind's 4px spacing scale: 8px inline gaps, 12px control groups, 16px cards/grids, 24px card/overlay padding, 32?48px section gaps. Use responsive 16/32px gutters. Dense tables use 16px horizontal and 12px vertical cell padding.

| Utility | Purpose | Radius |
| --- | --- | --- |
| rounded-sm | Small controls / selections | 8px |
| rounded-md | Inputs and buttons | 12px |
| rounded-lg | Menus and popovers | 16px |
| rounded-xl | Cards | 22px |
| rounded-2xl | Dialogs and panels | 24px |
| rounded-3xl | Floating navigation | 26px |

Round avatars and progress tracks use rounded-full. Shadows xs/sm/md/lg/xl map to flat, subtle, elevated card, floating menu and dialog tokens. Shadows derive from the theme overlay color and remain restrained in dark mode. Avoid custom per-page radii/shadows.

## Primitive inventory and variants

All installed primitives retain their exports, Radix state behavior, event contracts and refs. Token inheritance styles avatar, checkbox, switch, toggle/group, labels/forms, tabs, calendar, separator, collapsible, skeleton and tooltips. Source-level refinements cover controls, tables, overlays, menus, toast feedback and floating sidebar. Uninstalled catalog components (radio, slider, accordion, breadcrumbs, pagination, scroll-area, resizable, OTP, navigation/menubar/context/hover-card) were not added without a concrete need.

- Button: existing default, success, secondary, outline, ghost, destructive and link retained; soft added. sm/default/lg/icon sizes; native button `loading` disables and marks aria-busy while preserving its label. Use a meaningful accessible label on icon buttons. Loading content is only inserted for native buttons; asChild preserves the supplied child.
- Card: default, subtle, elevated, accent, inverse, interactive. Interactive supplies visual feedback; compose an actual link/button for keyboard activation rather than treating a div as clickable.
- Badge: default, secondary, outline, destructive retained; neutral, success, warning and info added. Destructive badges are quiet error surfaces while destructive buttons remain high-emphasis actions.
- Input/Textarea/Select: neutral surfaces, consistent 44px controls, focus rings, disabled appearance and aria-invalid error state. Associate descriptions/errors with aria-describedby. MultiSelectCombobox retains its API, now shows its selected labels and uses semantic feedback.
- Progress: default, success, warning, destructive, info; value clamped to 0?100, accessible value forwarded to Radix. Supply aria-label. An omitted value is semantically indeterminate; use LoadingState for the animated loading pattern.
- Sidebar: floating is the default; original sidebar/inset variants remain available. Expanded/icon collapse, mobile sheet, nested collapsible groups, badges, workspace header and profile footer are demonstrated without implementing Teamly application navigation.
- Dialog/AlertDialog/Sheet/Drawer/Popover: shared surfaces, radius, elevation, overlays and existing keyboard/focus management. Command retains grouped filtering and keyboard selection. Both installed toast systems inherit theme semantics.

## Reusable Teamly compositions

`src/components/shared` exports PageHeader, SectionHeader, MetricCard, StatusBadge/LeaveStatusBadge, AvailabilityBadge, AvailabilityProgress, EmployeeAvatar, AvatarGroup, EmptyState, LoadingState, ErrorState, SearchInput, FilterBar, IconButton, StaffingAlert, ChartContainer and CoverageChart. These components accept display data and callbacks, never fetch API data. Public declarations are supplied in index.d.ts and extended primitive declarations. Existing feature Heading/Empty/Panel exports delegate to these foundations while retaining their public contract.

```jsx
<Card variant="accent"><CardContent className="p-6">A calm highlight</CardContent></Card>
<Button loading={saving}>Save changes</Button>
<StatusBadge status="PENDING" />
<AvailabilityProgress available={16} total={20} minimum={15} />
<MetricCard label="Team size" value={128} variant="inverse" />
<IconButton label="Add employee"><Plus /></IconButton>
```

No chart library was installed in the baseline. CoverageChart is a small library-independent single-series bar primitive with equivalent screen-reader table data, labels, empty state, clamped values and chart tokens. Complex axes, multiple series, line charts and hover tooltips are deliberately deferred until a chart library is justified. ChartContainer is independent of that decision. No dashboard data or business calculation is included.

DateRangePicker, ConfirmationDialog and further wrappers were not added just to duplicate installed Calendar/AlertDialog. Compose the primitives when a real feature requires those patterns.

## Light and dark mode

The installed next-themes provider now wraps the existing providers/toasters with class-based themes, light default, optional system support and persisted preference. Root hydration suppression is limited to the html theme attribute. Dark mode uses forest-charcoal backgrounds and olive text accents; it is not an inversion. Never add a local hardcoded dark color override; consume the same semantic role. The showcase's Light theme and Dark theme buttons switch the whole preview.

## Accessibility and interaction

Retain Radix keyboard, escape-to-close, focus trapping, accessible titles/descriptions and selection behavior. Use labels on every control, meaningful icon labels, scope on table headers and text for statuses. Focus rings are visible; native controls are 44px by default, with deliberate compact variants. Respect reduced-motion using the global media rule. Semantic text pairs have automated 4.5:1 contrast checks in both themes. Contrast checks do not establish full WCAG compliance: keyboard, screen-reader, responsive and browser visual acceptance remain required.

## Showcase and future pages

Run `npm run dev`, then open `/design-system`. It is outside workspace authorization because examples contain only local illustrative data. In every non-development environment the route calls notFound(), and is excluded from indexing. It is not linked from application navigation. Sections cover palette, typography, spacing/shadows, all installed control families, surface variants, statuses, people, tables/charts, sidebar/tabs/command, menus/overlays, alerts/toasts/loading/empty states, with local interactive examples and usage snippets.

Future pages should compose these primitives, use shared headers and state components, choose semantic variants before adding class overrides, use existing spacing tokens, and keep data fetching in feature code. Introduce a new token only for a reusable semantic role. Add new components only for repeated, concrete needs. Keep exports/backward compatibility and test focus, errors, disabled/loading states and both themes.

## Validation and limitations

See `docs/DESIGN_SYSTEM_REPORT.md` for commands and final results. The browser test host was unavailable in this session: rendered visual comparison, actual viewport resizing, keyboard focus traversal and interactive overlay inspection could not be performed. HTTP rendering, production route gating, CSS contrast, declarations, lint/build and existing unit tests are checked separately. Do not treat those checks as a substitute for visual/accessibility sign-off.
