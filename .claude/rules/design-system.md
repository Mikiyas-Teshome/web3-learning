# Design system

Editorial and calm: warm paper in light mode, ink in dark mode, one ultramarine accent, green for success. Learning content gets generous whitespace and a ~70ch reading column.

- **Type**: `font-display` (Instrument Serif) for headings and big numbers. Geist sans for UI and body. Geist Mono for labels, metadata, code and hashes. Small labels are `font-mono text-[11px] uppercase tracking-wider text-muted`.
- **Colour tokens**: `bg`, `surface`, `raised`, `sunken`, `line`, `line-strong`, `ink`, `ink-2`, `muted`, `accent`, `accent-soft`, `ok`, `ok-soft`, `warn`, `warn-soft`, `bad`, `bad-soft`, `flame`, `code`. Green means valid or done, red means invalid or wrong, flame means streaks.
- **Surfaces**: cards are `rounded-2xl border border-line bg-surface`. Hover with `hover:border-line-strong` and an optional `hover:shadow-card`.
- **Primary action**: `rounded-full bg-ink text-bg`. Use the accent fill (`bg-accent text-accent-ink`) only for the single most important action on a page (complete lesson, start exam).
- **Progress visuals**: `Ring` for module and level completion, `Bar` for linear progress, `Heatmap` for activity. Never invent new chart styles. Extend these.
- **Code**: always through `CodeBlock` (Shiki, `github-light-default` / `vesper`), with a filename, line numbers and optional highlighted lines.
- Every new component must look right in both themes. Check with the toggle in the header.
