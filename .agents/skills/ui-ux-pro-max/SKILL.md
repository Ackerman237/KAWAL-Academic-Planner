---
name: ui-ux-pro-max
description: Complete professional UI/UX engineering framework prioritizing friction reduction, state completeness, information foraging, and platform ergonomics.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode)
metadata:
  version: "1.0.0"
  source: "nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max"
---

# UI/UX Pro Max Framework

Comprehensive UI/UX standards ensuring frictionless user journeys, complete state machines, and ergonomic interfaces across web and mobile surfaces.

---

## The Priority 1→10 UX Hierarchy

1. **Zero Layout Shift (CLS $\le 0.05$)**:
   - All media (covers, posters, reader spreads) must declare explicit aspect ratios (`aspect-ratio: 2 / 3` or `16 / 9`) or skeleton placeholders to prevent jarring layout jumps during image loading.
2. **State Completeness**:
   - Every interactive component must handle all 8 states:
     `Idle` → `Hover` → `Active/Pressed` → `Focus-Visible` → `Disabled` → `Loading (Skeleton)` → `Empty` → `Error (Fallback)`.
3. **Ergonomic Touch Targets**:
   - Mobile interactive elements (buttons, bottom dock tabs, chapter rows, scrubber handles) must provide at least $44 \times 44\text{px}$ of touch area or adequate clearance to prevent mis-taps.
4. **Information Foraging**:
   - Structure dense information (chapter lists, library grids, catalog filters) for high-speed scanning: bold chapter numbers, distinct badges, clear status tags (Berjalan / Tamat).
5. **Progressive Disclosure**:
   - Keep primary views uncluttered. Provide expandable drawers or accordions for deep settings, secondary credits, or lengthy synopses.
6. **Resilient Asset Fallback**:
   - Every external image element must implement an `@error` fallback handler to prevent broken image icons from disrupting the layout.
7. **Keyboard Accessibility**:
   - Full keyboard operability: `Tab` / `Shift+Tab` for sequential focus, `Esc` to dismiss modals/drawers, `Enter` / `Space` to activate, arrow keys for pagination and sliders.
8. **Spatial Rhythm**:
   - Strict 4px/8px spatial scale: $4\text{px}$, $8\text{px}$, $12\text{px}$, $16\text{px}$, $24\text{px}$, $32\text{px}$, $48\text{px}$.
9. **Instant Reader Affordance**:
   - Reader controls auto-hide during active reading and reveal on single tap or mouse move. Top and bottom bars must never obscure reading content.
10. **Offline Transparency**:
    - Clearly mark chapters downloaded to local storage (`is-offline` badge) and display reliable progress indicators for download queues.

