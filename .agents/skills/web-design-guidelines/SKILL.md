---
name: web-design-guidelines
description: Modern web performance and responsive design standards based on Google Web Vitals, fluid typography, multi-device layout adaptivity, and seamless mobile ergonomics.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode)
metadata:
  version: "1.0.0"
  source: "google/web-design-guidelines"
---

# Web Design Guidelines & Core Web Vitals

Performance, responsive ergonomics, and layout standards derived from Google Web Design Guidelines to guarantee buttery-smooth, resilient reading experiences across all devices.

---

## 1. Core Web Vitals Performance Targets

- **Largest Contentful Paint (LCP) $\le 2.5\text{s}$**:
  - Preload billboard hero posters or reader cover images with `loading="eager"`.
  - Lazy load offscreen comic cards with `loading="lazy"` and `decoding="async"`.
- **Interaction to Next Paint (INP) $\le 200\text{ms}$**:
  - Keep main thread responsive during chapter transitions, search filtering, and drawer animations.
  - Debounce search input handlers ($250 \text{--} 300\text{ms}$) to prevent input lag.
- **Cumulative Layout Shift (CLS) $\le 0.05$**:
  - Always reserve space for dynamic assets and image covers with explicit aspect ratios (`aspect-ratio: 2 / 3` for manga, `16 / 9` for video thumbnails).

---

## 2. Multi-Device Layout Adaptivity

Support 5 critical viewport tiers:
1. **Compact Mobile ($< 480\text{px}$)**:
   - Single-column feeds, full-width search bar row, floating elevated bottom navigation dock, drawer sheets anchored to bottom.
2. **Standard Tablet ($480\text{px} \text{--} 1024\text{px}$)**:
   - 2-to-3 column grids, collapsible sidebars, auto-hide topbars on scroll down to reclaim vertical reading canvas.
3. **Standard Desktop ($1024\text{px} \text{--} 1440\text{px}$)**:
   - 4-to-5 column grids, persistent side navigation, asymmetric editorial billboard hero.
4. **Widescreen ($1440\text{px} \text{--} 1920\text{px}$)**:
   - 5-to-6 column grids, expanded chapter detail side-by-side layout.
5. **Ultra-Wide ($> 1920\text{px}$)**:
   - Bound content container to `max-width: 1400px` to maintain comfortable eye-scan tracks and prevent content dispersion.

---

## 3. Responsive Navigation Behaviors

- **Scroll-Aware Topbars**:
  - On scroll down past $70\text{px}$, smoothly slide header out of view (`transform: translateY(-100%)`) to eliminate the "double bar" feeling and maximize canvas space.
  - On scroll up (delta $\le -8\text{px}$), immediately slide header back into view.
- **Safe Area Insets**:
  - Mobile bottom bars and floating docks must respect `env(safe-area-inset-bottom)` to avoid overlapping hardware home bars and gesture navigation zones.

