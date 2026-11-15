---
name: web-accessibility
description: Complete W3C WCAG 2.2 Level AA accessibility guidelines, covering color contrast, keyboard navigation, focus management, target sizes, and assistive markup.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode)
metadata:
  version: "1.0.0"
  source: "w3c/skill@web-accessibility"
---

# W3C Web Accessibility Guidelines (WCAG 2.2 AA)

Engineering rules to ensure digital reading interfaces are fully perceivable, operable, understandable, and robust for all users.

---

## 1. Contrast Minimums (WCAG 1.4.3 & 1.4.11)

- **Normal Text ($< 18\text{pt}$ / $< 24\text{px}$)**: Minimum contrast ratio of **$4.5:1$** against adjacent background.
- **Large Text ($\ge 18\text{pt}$ / $\ge 24\text{px}$, or $\ge 14\text{pt}$ bold)**: Minimum contrast ratio of **$3.0:1$**.
- **User Interface Components & Boundaries**: Interactive icons, form borders, active tab outlines must meet at least **$3.0:1$** contrast against surrounding surfaces.
- **Dynamic Theme Safety**: When using themes with light backgrounds (e.g. Washi Paper `#F5F2EB`), never use hardcoded `#FFFFFF` text or borders.

---

## 2. Keyboard Operability & Focus Management

- **Focus Visible (WCAG 2.4.7)**:
  - Every focusable element must display a distinct visual ring when navigated via keyboard:
    ```css
    :focus-visible {
      outline: 2px solid var(--custom-accent);
      outline-offset: 2px;
    }
    ```
- **Focus Not Obscured (WCAG 2.4.11)**:
  - Focused items must never be covered by sticky navigation bars or floating docks. Provide generous page bottom clearance:
    ```css
    padding-bottom: var(--page-bottom-clearance, 96px);
    ```
- **Logical Tab Order**:
  - Focus order must match the visual reading order (left-to-right, top-to-bottom).

---

## 3. Touch Target Ergonomics (WCAG 2.5.8)

- Interactive elements on mobile screens must measure at least **$44 \times 44\text{px}$** of touch target area (including padding or surrounding clearance).
- Maintain safe distance between adjacent interactive elements to prevent accidental touches.

---

## 4. Semantic Markup & ARIA Landmarks

- Use native semantic tags: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<button>`, `<input>`.
- Any icon-only button must include an explicit, localized `aria-label` or `title`.
- Dropdown triggers and collapsibles must declare `:aria-expanded="isOpen"`.
- Modals must declare `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="[modal-title-id]"`.

