# Code style

- Zero comments. If code needs a comment, rename, extract a function, or introduce a type instead.
- Function components with named exports. Default exports only where Next.js requires them (pages, layouts, `not-found`).
- File names in kebab-case. Components in PascalCase. Hooks start with `use`.
- Imports use the `@/` alias for anything outside the current folder.
- Keep components under ~200 lines. Split by responsibility when they grow.
- Derive values during render instead of syncing them into state with effects.
- Compose class names with `cn()` from `src/lib/cn.ts`. Use no other class utilities.
- Icons come from `lucide-react`, sized with `size-*` utilities.
- Accessibility: interactive elements are `button` or `a`, icon-only buttons have `aria-label`, and focus styles are never removed.
- Respect `prefers-reduced-motion`. Animations use the `rise` and `pop` classes from `globals.css`.
