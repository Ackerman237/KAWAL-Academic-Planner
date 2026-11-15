---
name: Neo-Brutalist Academic
colors:
  surface: '#fcf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0eded'
  surface-container-high: '#eae7e7'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#4d4634'
  inverse-surface: '#313030'
  inverse-on-surface: '#f3f0ef'
  outline: '#7e7662'
  outline-variant: '#d0c6ae'
  surface-tint: '#725c00'
  primary: '#725c00'
  on-primary: '#ffffff'
  primary-container: '#ffd84d'
  on-primary-container: '#735e00'
  inverse-primary: '#e9c339'
  secondary: '#4c5d8c'
  on-secondary: '#ffffff'
  secondary-container: '#b7c8fe'
  on-secondary-container: '#425381'
  tertiary: '#ab3326'
  on-tertiary: '#ffffff'
  tertiary-container: '#ffd1ca'
  on-tertiary-container: '#ae3528'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffe07e'
  primary-fixed-dim: '#e9c339'
  on-primary-fixed: '#231b00'
  on-primary-fixed-variant: '#564500'
  secondary-fixed: '#dae2ff'
  secondary-fixed-dim: '#b4c5fb'
  on-secondary-fixed: '#031945'
  on-secondary-fixed-variant: '#344573'
  tertiary-fixed: '#ffdad5'
  tertiary-fixed-dim: '#ffb4a8'
  on-tertiary-fixed: '#410000'
  on-tertiary-fixed-variant: '#8a1b12'
  background: '#fcf9f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
  paper: '#f5f0e6'
  ink: '#171717'
  c-yellow: '#ffd84d'
  c-coral: '#ff705d'
  c-mint: '#a9d9c3'
  c-periwinkle: '#b8c9ff'
  c-sky: '#a9daea'
  c-pink: '#f7bfd8'
  c-lilac: '#d8c4f5'
  c-peach: '#ffcba4'
  c-stone: '#d9d4c7'
typography:
  display-lg:
    fontFamily: Space Grotesk
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 26px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Space Grotesk
    fontSize: 17px
    fontWeight: '700'
    lineHeight: 22px
  title-sm:
    fontFamily: Space Grotesk
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 20px
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-md:
    fontFamily: Space Grotesk
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
  label-sm:
    fontFamily: Space Grotesk
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.875rem
  space-lg: 1.5rem
  space-xl: 1.75rem
---

## Brand & Style
Neo-Brutalist Academic blends playful collegiate energy with high-utility brutalism. Designed for university students managing rigorous schedules and tight deadlines, it delivers punchy tactility, unapologetic legibility, and high-contrast focus. The visual direction leverages warm paper backgrounds, ink-black hard outlines, and vibrant color-blocked badges to make mundane academic organization feel tactile, responsive, and engaging.

## Colors
The palette is grounded by a warm textured paper canvas (`#f5f0e6`) and sharp jet ink (`#171717`) for structural outlines and typography. Vibrant functional pastels categorize subjects and priority states:
- **Primary (`#ffd84d`)**: Active navigation states, primary FAB, and current day/status highlights.
- **Coral (`#ff705d`)**: Urgent deadline warnings and overdue task notifications.
- **Categorical Accents**: `c-sky`, `c-periwinkle`, `c-peach`, and `c-pink` designate course categories and subjects.
- **Mint (`#a9d9c3`)**: Success and completed checklist states.

## Typography
Typography pairs technical expressiveness with pragmatic legibility:
- **Headlines & Labels**: Set in **Space Grotesk** for structured, confident personality with tight letter spacing and prominent weights. Numeric schedule stamps always use tabular lining figures.
- **Body**: Set in **Inter** for compact metadata, subheadings, and secondary descriptions.

## Layout & Spacing
The layout follows a mobile-first, vertical narrative rhythm constrained to standard mobile viewports (max-w-lg):
- **Outer Bounds**: Consistent 16px (`1rem`) horizontal canvas margins.
- **Section Rhythm**: Sections are separated by 24px (`1.5rem`) to 28px (`1.75rem`) vertical gaps.
- **Content Stacking**: List cards and timeline rows sit 12px to 14px apart.
- **Safe Areas**: Top and bottom views strictly incorporate environment safe-area insets (`pt-safe`, `pb-safe`), with 112px bottom padding on scrollable containers to clear the floating bottom navigation.

## Elevation & Depth
Depth is created purely through neo-brutalist hard drop shadows without blur, paired with rigid 2px solid outlines:
- **Standard Cards & Buttons**: 2px solid `#171717` border with `3px 3px 0px #171717` offset shadow.
- **Badges & Micro Elements**: 2px solid `#171717` border with `1px 1px 0px #171717` offset shadow.
- **Floating Action Buttons**: Elevated circular button with `4px 4px 0px #171717` shadow.
- **Active Interactions**: Buttons compress into the canvas on press using `active:translate-x-[2px] active:translate-y-[2px]` and active shadow reduction, mimicking physical mechanical switch actuation.

## Shapes
Shapes maintain structured geometry with controlled corner softening:
- **Containers & Cards**: `rounded-[8px]` across content cards, banners, and app utility controls.
- **Tags, Badges & Checkboxes**: `rounded-[6px]` or `rounded-[4px]` for tight internal elements.
- **Primary Action (FAB)**: Fully circular (`rounded-full`) to contrast against the rectangular content grid.

## Components
- **Cards & Articles**: White background containers wrapped in 2px `#171717` solid borders with 3px solid ink offset shadows. Internal padding sits at 14px (`0.875rem`).
- **Pills & Badges**: Compact tags with 2px borders, capitalized uppercase Space Grotesk labels, and solid pastel fills (`c-periwinkle`, `c-sky`, `c-peach`, `c-yellow`).
- **Checkboxes**: 20x20px square controls with a 2px border. Toggling transitions background to `c-mint` with a heavy check stroke (`stroke-width: 3.5`), while applying line-through and 50% opacity to associated task titles.
- **Calendar Strip**: 7-column grid card. The current date container is highlighted in solid `c-yellow` with an internal 2px border, topped with tabular day numbers and event dot indicators.
- **Bottom Navigation**: Fixed bar anchored to the bottom with a 2px top border on a `paper` backdrop. Selected tab is wrapped in a yellow pill container with a 2px ink shadow; the primary [+] creation button protrudes 12px above the bar inside a 56px yellow circular container.