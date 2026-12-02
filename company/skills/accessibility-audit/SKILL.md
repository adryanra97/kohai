---
name: accessibility-audit
description: Check a user interface against the core WCAG 2.2 AA requirements. Use when building or verifying any screen.
---

# Accessibility audit

Check every screen for:
- **Keyboard:** everything works without a mouse; focus is visible and in a
  sensible order; no keyboard traps.
- **Names:** every control and image has an accessible name or text alternative.
- **Contrast:** text at least 4.5:1, large text and UI parts at least 3:1.
- **Not colour alone:** status and errors also use text or icons.
- **Motion:** animation respects reduced-motion settings.
- **Targets:** interactive targets at least 24×24 CSS pixels.
- **Errors:** form errors say what is wrong and how to fix it.

Report failures with the screen, element, rule, and a suggested fix.
