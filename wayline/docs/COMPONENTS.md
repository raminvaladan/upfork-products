# System components

See `docs/CONVENTIONS.md` for the full list with props. The essentials:

| Component | File | Use |
| --- | --- | --- |
| `Page`, `PageHeader`, `Card`, `Facts`, `useCrumbs` | `components/system/page.tsx` | Page frame, title row, cards, label/value lists, breadcrumbs |
| `KpiTile`, `KpiRow`, `DeltaChip`, `useTween` | `components/system/kpi.tsx` | Numbers that tween, never truncate, explain themselves |
| `StatusBadge`, `FAMILY_CLASS` | `components/system/status-badge.tsx` | The one status badge (icon + label) |
| `EntityLink`, `EntityPreview` | `components/system/entity.tsx` | Every reference is a link with a hover preview |
| `DataTable` | `components/data-table/data-table.tsx` | Sorting, URL state, views, filters, bulk bar, export, sticky columns, virtualisation, phone cards |
| `FormPage`, `Field`, `Readiness`, `useDraft` | `components/system/form-page.tsx` | Create/edit pattern with section nav, summary, readiness and drafts |
| `RecordActions`, `StatusStepper`, `Timeline`, `ActivityCard`, `CopyId` | `components/system/detail.tsx` | Detail page building blocks |
| `Sparkline`, `Meter`, `RingGauge`, `Bullet`, `StackedBar`, `Heatmap`, `Flow` | `components/system/charts.tsx` | Lightweight SVG charts |
| `TrendArea`, `VolumeOnTimeChart` | `components/charts/trend-charts.tsx` | Time series (recharts) |
| `EmptyState`, `InlineAlert`, `ErrorState`, `PageSkeleton` | `components/system/states.tsx` | States |
| `VehicleGlyph`, `ProductGlyph`, `LogoMark` | `components/system/*`, `components/brand/logo.tsx` | Imagery |
| `FleetMap`, `RouteMap`, `PlannerMap` | `components/map/*` | Maps |
