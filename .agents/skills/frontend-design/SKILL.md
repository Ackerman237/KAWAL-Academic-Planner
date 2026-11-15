---
name: frontend-design
description: Guidelines and patterns for creating distinctive, high-craft frontend interfaces with deliberate visual hierarchy, purposeful typography, and elimination of generic AI slop clichés.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode)
metadata:
  version: "1.0.0"
  source: "anthropics/skills@frontend-design"
---

# Frontend Design Standards

Guidelines for crafting distinctive, production-grade frontend interfaces with strong aesthetic intentionality, editorial hierarchy, and authentic visual character.

---

## 1. Core Principles

1. **Content-First Art Direction**:
   - Layouts must serve the media and reading experience, not showcase arbitrary decorative containers.
   - Use whitespace (*Ma* 間) deliberately to guide attention rather than crowding with cards.
2. **Typography with Purpose**:
   - Establish a strict modular scale: Display/Serif for high-impact titles, Sans-serif for navigation and controls, Monospace for metadata tags and chapter numbers.
   - Line lengths must stay between $45 \text{--} 75$ characters (`max-width: 65ch`) for effortless readability.
3. **Restrained Color Palettes**:
   - Primary surfaces derive from authentic material archetypes (e.g. Washi paper, forged iron, indigo dye).
   - Use accent colors sparingly (primary CTA, active status indicator, focused selection) rather than painting entire surfaces with gradients.

---

## 2. Elimination of AI Slop Clichés

Always avoid the following LLM design anti-patterns:
- ❌ **Diffuse Multi-Glows**: No `box-shadow: 0 0 25px rgba(...)` on resting cards or buttons.
- ❌ **Unwarranted Blur Glassmorphism**: No `backdrop-filter: blur(...)` where solid surfaces with crisp borders (`1px solid var(--border)`) perform faster and look sharper.
- ❌ **Hover Image Scaling**: Never apply `transform: scale(1.05)` to content covers or video cards on hover; use subtle border shifts (`border-color`) or clean offset elevations (`translate(-1px, -1px)`).
- ❌ **Nested Card Syndrome**: Avoid placing cards inside cards inside cards. Flatten metadata directly onto the base canvas.
- ❌ **Low Contrast Muted Grays**: Text must never drop below WCAG $4.5:1$ contrast against the underlying background.

---

## 3. Interaction Affordances & Micro-Interactions

- **Tactile Feedback**:
  - Buttons must clearly register hover, active/pressed (`transform: translate(1px, 1px)` or subtle opacity shift), and keyboard `:focus-visible` state.
- **Predictable Transitions**:
  - Keep interactive transitions between $100\text{ms} \text{ and } 200\text{ms}$ with spring or ease-out curves (`cubic-bezier(0.16, 1, 0.3, 1)`).
  - Avoid layout-shifting animations that cause Cumulative Layout Shift (CLS).

