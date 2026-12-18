# Keyloop Inventory Dashboard — Design System

## Product and use context

This is an **Operate** interface for dealership managers reviewing stock and deciding what to do next. The interface should make vehicle inventory easy to scan, bring aging stock and incomplete listings into view, and keep each recorded decision attached to its vehicle and author.

## Design direction

Use a precise, calm operations-console style: information first, clear grouping, compact but comfortable data density, and restrained color reserved for actions and meaningful status. The UI should feel dependable during repeated daily use, not like a marketing site or analytics presentation.

**Working-scene assumption:** a manager reviews stock at a dealership office on a laptop or desktop, with occasional checks on a phone while moving around the showroom. Favor a light, high-contrast workspace that stays readable in bright ambient light; confirm this assumption if the intended demo usage changes.

## Interface principles

- **Scan before exploring.** Keep dealership context, inventory totals, active filters, and the vehicle list in a stable hierarchy.
- **Explain every signal.** Show why a vehicle is highlighted, such as “In stock 94 days” or “No listing photos”. Never rely on color alone.
- **Make decisions explicit.** A manager chooses and records an action; the interface must not imply automatic repricing or an automatic stock change.
- **Keep the current context visible.** Show the selected dealer group/dealership and make switching location predictable.
- **Use density with restraint.** Prefer a readable inventory table on wide screens and a focused vehicle-card layout on narrow screens.

## Visual foundations

### Color roles

Use semantic design tokens rather than one-off utility colors. Map these roles to the shadcn/ui theme variables when the application is scaffolded:

- **Canvas and surface:** light neutral page background, clear card/table surfaces, and quiet borders.
- **Text:** high-contrast foreground for primary information and muted foreground for secondary metadata.
- **Primary action:** a restrained blue tone for links, focus, and the main action button.
- **Aging signal:** amber warning treatment for stock over 90 days.
- **Missing-photo signal:** neutral informational treatment with an icon and explanatory text; reserve red for destructive or blocking errors.
- **Success and error:** semantic green and red treatments, each paired with text or an icon.

Keep contrast readable and do not communicate status by hue alone. Use color on a badge, icon, or small edge rather than tinting entire rows by default.

### Typography and spacing

- Use a legible system sans-serif UI font. Use tabular numerals for days in stock, prices, and counts.
- Establish a clear hierarchy: page title, section heading, table content, then supporting labels and timestamps.
- Use a consistent 4 px base spacing scale, with 8 px as the common layout step.
- Keep table rows and controls compact enough for dealership inventory work while leaving enough height for readable labels and keyboard focus.

## Core screen patterns

1. **Application shell:** persistent navigation, current dealer group/dealership context, and signed-in manager menu.
2. **Inventory overview:** concise summary counts for total inventory, aging vehicles, and listings missing photos.
3. **Filter and search bar:** visible active filters, clear reset behavior, and pagination that preserves the current dealership scope.
4. **Vehicle list:** prioritize vehicle identity, stock age, price, key specifications, photo completeness, signal reason, and latest proposed action. Keep row actions discoverable and keyboard reachable.
5. **Vehicle detail/action panel:** show the signal explanation, relevant vehicle context, current proposed action, and append-only action history. Collect action status and manager note in an explicit form.

## Component conventions

- Use shadcn/ui primitives as accessible building blocks and compose product-specific patterns from them.
- Use Tailwind CSS utilities for layout and styling. Use a shared `cn` helper with `tailwind-merge` when combining conditional or caller-provided classes.
- Prefer semantic variants such as `default`, `secondary`, `outline`, and `destructive`; add project variants only when they express a recurring meaning.
- Give buttons clear verbs. Use tooltips only as supplemental explanation, never as the sole label for an important action.
- Use icons to reinforce text, not replace accessible names.

## Required states and behavior

Every data-driven screen should define loading, empty, error, and success states. Also cover no search results, no dealership access, expired sign-in link, and unavailable database/email service. Preserve filters during pagination and return a clear message when an action cannot be saved.

## Responsive and accessible behavior

- At wide widths, use a table for efficient inventory scanning.
- At narrow widths, move secondary vehicle fields into a card/detail view and keep primary signal and action visible.
- Support keyboard navigation, visible focus, labeled controls, logical headings, and screen-reader text for icon-only controls.
- Respect reduced-motion preferences. Avoid motion that delays reading or completing an action.

## Implementation boundary

This document defines product-facing visual and interaction rules. Exact CSS variables, component files, and breakpoints should be established alongside the first UI implementation and kept aligned with the approved spec and accessibility checks.
