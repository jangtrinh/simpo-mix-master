---
name: SIMPO Studio v2.2 Showcase
colors:
  bg: "#f8f9fa"
  surface: "#ffffff"
  surface-alt: "#f1f3f5"
  ink: "#18181b"
  ink-2: "#3f3f46"
  muted: "#52525b"
  line: "#e4e4e7"
  line-strong: "#d4d4d8"
  new: "#047857"
  new-dark: "#065f46"
  new-soft: "#ecfdf5"
  old: "#9a3412"
  old-dark: "#7c2d12"
  old-soft: "#f4f4f5"
  fail: "#b91c1c"
  fail-soft: "#fef2f2"
typography:
  sans: "Be Vietnam Pro"
  mono: "IBM Plex Mono"
  sizes:
    xs: "0.75rem"
    sm: "0.875rem"
    base: "1rem"
    lg: "1.125rem"
    xl: "1.375rem"
    "2xl": "1.875rem"
    "3xl": "clamp(2.15rem, 4.4vw, 3.25rem)"
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  pill: "9999px"
spacing:
  base: "8px"
  container: "1180px"
  section-y: "64px"
---

# DESIGN.md — SIMPO Studio v2.2 Comparison Surface

Mode: **Experience + Operate** (audio A/B comparator backed by forensic metrology and direct release downloads).

- **Palette:** Cool alabaster light theme (`#f8f9fa` / `#ffffff`) with WCAG-AA verified Emerald (`#047857`, `5.48:1` vs white) for Studio v2.2 and Deep Rust (`#9a3412`, `7.0:1` vs white) for the external reference master.
- **Typography:** `Be Vietnam Pro` (purpose-built Vietnamese diacritics) paired with `IBM Plex Mono` strictly for measurements, timecodes, hashes, and codec metrics.
- **Floors:** Zero functional text below `12px`, `>= 44px` touch targets on `<= 1024px` viewports, no colored left-stripe borders, no double border+shadow stacks, guarded `:hover`, full `prefers-reduced-motion` / `prefers-reduced-transparency` / `prefers-contrast` support, zero Unicode emoji/glyph icons.
