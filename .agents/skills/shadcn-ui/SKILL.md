---
name: shadcn-ui
description: Design principles, semantic tokens, and component architecture patterns inspired by shadcn/ui for crafting accessible, clean, and composable UI primitives.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode)
metadata:
  version: "1.0.0"
  source: "shadcn/shadcn-ui@latest"
---

# shadcn/ui Design Principles & Component Tokens

Architecture patterns, design token taxonomy, and component conventions derived from shadcn/ui, optimized for Vue and vanilla CSS design systems.

---

## 1. Design Token Taxonomy

Components derive their appearance from semantic tokens rather than hardcoded hex colors:

- `background` / `foreground`: Canvas background and primary high-contrast text.
- `surface` / `surface-foreground`: Elevation containers (cards, dropdowns, headers).
- `surface-hover` / `surface-active`: Interactive surface states.
- `primary` / `primary-contrast`: Brand action accent and guaranteed legible contrast text.
- `muted` / `muted-foreground`: Secondary backgrounds and supporting caption text.
- `border` / `border-strong`: Restrained 1px container boundaries and divider lines.
- `ring`: Visible focus outline indicator with `outline-offset: 2px`.
- `radius`: Consistent geometric corners (`sm: 2px`, `md: 4px`, `lg: 8px`).

---

## 2. Component Primitives & Variants

### Button Primitives
- **Primary / Default**: Solid accent background (`var(--custom-accent)`), high-contrast text (`var(--custom-accent-contrast)`), subtle active compression (`translate(1px, 1px)`).
- **Secondary**: Elevated surface (`var(--custom-surface-hover)`), subtle border, primary text.
- **Outline**: Transparent background, crisp 1px border (`var(--custom-border-strong)`), hover fills with muted surface.
- **Ghost**: No border, transparent background, highlights on hover.
- **Icon Only**: Square/pill container with centered SVG icon and explicit `aria-label`.

### Modal & Dialog Standards
- Solid backdrop overlay with controlled opacity ($85\text{--}90\%$).
- Auto-focus the primary action or close button on open.
- Trap keyboard focus inside the modal until dismissed.
- Support `Esc` key dismissal and clicking the outside backdrop.

### Dropdown & Menu Standards
- Floating panel anchored directly beneath trigger.
- Full keyboard support: Arrow keys navigate items, `Enter` / `Space` select, `Esc` dismisses.
- Highlight active/selected items with distinct checkmark indicators.

