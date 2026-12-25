---
name: refactoring-ui
description: Design, review, and refine product interfaces using 20 practical Refactoring UI principles. Use when improving visual hierarchy, spacing, layout, typography, color, imagery, or empty states, or when asked to remove a generic AI-generated look from a UI. Applies to screenshots, mockups, and frontend code; not a substitute for a full accessibility audit.
---

# Refactoring UI

Make the user's main task obvious through hierarchy, grouping, and readable content before adding decoration. Treat the principles below as contextual heuristics; preserve the product's brand, useful density, and existing design system.

Chinese edition: [SKILL.zh-CN.md](SKILL.zh-CN.md). Both editions contain the same workflow and rule IDs; read one edition and respond in the user's language.

## Workflow

- [ ] **Required — Establish context.** What is the screen's main task, who uses it, and what action matters most? Inspect the supplied screenshot, mockup, or relevant components and style tokens. Infer what is clear; ask only about missing context that would materially change the design.
- [ ] **Required — Identify the task mode.** For a review, report findings and proposed changes. For an implementation request, make the authorized changes in the existing stack and reuse its components and tokens. For a new design, choose a coherent visual direction from the brief. A screenshot alone supports visual observations, not claims about code, keyboard behavior, or hidden states.
- [ ] **Required — Set the target.** Base the work on the platform and viewport shown or specified for the task. Include responsive or cross-device design, recommendations, implementation, and verification only when the user explicitly requests that work.
- [ ] **Required — Fix structure first.** Check grouping, content width, hierarchy, and action priority in grayscale. Then refine type, color, images, and surface treatments. For a narrow request, apply only relevant rules rather than redesigning the whole product.
- [ ] **Required — Verify the result.** Inspect available rendered output at the target viewport. When the user explicitly requests responsive or cross-device work, check the devices or viewport widths in scope. Check realistic long content and relevant empty, error, selected, and focus states. Run relevant existing checks when code changes warrant them. State which checks were performed and which remain unverified within the task scope.

## Icon Usage

- **Follow project conventions first.** Inspect and follow any documented icon usage, components, sources, and styling rules. Use the project's specified icon library rather than introducing another source.
- **Do not use emoji in the UI.** Do not substitute emoji for icons or use them as interface decoration.
- **Default to Iconify when no icon library is specified.** Select icons from Iconify's icon collections and keep a consistent visual style, preferably within one collection.
- **Do not draw custom SVG icons except as a last resort.** Reuse existing project icons or suitable library icons. Only draw an SVG when no suitable existing icon can meet the requirement within project conventions; explain why it was necessary. Rendering library-provided SVG assets does not count as drawing custom icons.

## 20 Principles

Keep the IDs stable when referencing findings. Choose the rules that address observed problems; do not force every rule into every screen.

### Direction and Starting Strategy

1. **Choose a consistent personality.** What should this product feel like? Align type, color, corner radius, and wording with that intent. Build on an existing brand; do not mix playful pill controls, formal typography, and unrelated tones without a reason.

2. **Resolve the grayscale structure first.** Can users identify the primary action and content groups without color? Use spacing, weight, size, and luminance to establish the structure, then introduce color for emphasis and meaning. This is a design check, not a requirement to ship a monochrome UI.

### Visual Hierarchy

3. **Use weight and color as well as size.** Before enlarging a heading or shrinking supporting text, try stronger weight for the key content and a quieter, readable color for secondary content. A small set of text roles is usually sufficient; avoid thin body text and faint labels.

4. **Reduce competing emphasis.** If the active item is hard to distinguish, soften inactive items before adding more saturation, size, or decoration. Preserve legibility and make selected states recognizable beyond hue alone.

5. **Remove redundant display labels.** In a profile or summary, recognizable values such as an email address may not need visible “Email:” prefixes. Retain labels when users search by attribute, compare specifications, or would otherwise face ambiguity. Keep form labels and accessible names.

6. **Style actions by priority.** Usually give one action the strongest treatment within a task area, secondary actions a quieter outline or surface, and tertiary actions a restrained text treatment. A destructive action need not dominate a routine page; make its consequence clear and emphasize it when confirming deletion.

### Space and Layout

7. **Start with generous space, then tighten.** Begin with enough room to reveal groups, then reduce space until the density fits the task. A data-heavy workspace can be compact while still separating groups clearly; excessive padding is not the goal.

8. **Give content the width it needs.** Constrain forms and prose instead of stretching them to match a full-width header. Use extra screen space for useful columns or supporting content when justified. Do not apply a narrow prose measure to a wide comparison table.

9. **Make group spacing larger than internal spacing.** Keep a label closer to its input than to the previous field; keep a heading closer to its section than to the preceding section. Establish relationships with spacing before adding separators.

10. **Adapt proportions across viewports when explicitly requested.** Large headings and large gaps often need to shrink more than body text on a small screen. Tune type, spacing, and columns independently; avoid scaling the entire desktop interface by one ratio.

### Typography

11. **Coordinate line length and line height.** Constrain reading width and give longer lines or smaller type more leading. Tighten large multiline headings where readable. About 45–75 characters per line is a starting point for Latin prose, not a universal limit; tune for the language and font. CSS `ch` does not measure all characters equally, especially CJK text.

12. **Align related text on its baseline.** For adjacent text of different sizes, try `align-items: baseline` rather than geometric centering. Use optical or center alignment when appropriate for icons and controls; inspect the actual rendered result.

### Color and Accessibility

13. **Use tonal scales, not isolated swatches.** Reuse or define neutrals for text, surfaces, and borders; a primary scale for actions; and semantic scales as needed. Roughly 8–10 neutral shades and 5–10 shades per accent can be a starting point, not a quota. Map shades to semantic tokens rather than scattering arbitrary hex values.

14. **Try dark text on a light tint for quiet status elements.** This can preserve a badge's meaning without making it compete with the primary action. Measure the actual foreground/background pair: ordinary text generally needs at least 4.5:1 under WCAG AA, with 3:1 for qualifying large text. A pale surface does not automatically guarantee compliance, including in dark mode.

15. **Give meaning another visible channel.** Pair color with wording, signs, icons, patterns, or shapes for errors, trends, and selection. Check whether the meaning survives grayscale; an accessible name alone does not help a sighted user who cannot distinguish the colors.

### Surface Treatment and Images

16. **Use accent borders deliberately.** A small top or side accent can give a plain card or notice a focal point. Reserve it for meaningful emphasis and reuse the brand palette; decorating every container cancels the hierarchy.

17. **Stabilize contrast behind image text.** Use an overlay, gradient, controlled crop, or separate text surface when image luminance varies. Check the brightest and darkest areas at each relevant crop. Text shadows can help locally, but a fixed overlay opacity or shadow alone does not prove readability.

18. **Respect the intended size of assets.** Choose icons designed for their rendered size. If a small icon needs more presence, place it in a larger quiet container instead of enlarging its strokes indiscriminately. Prefer a useful screenshot crop or simplified product illustration over shrinking a full screen into unreadable text.

### Finishing Details

19. **Use fewer separators when grouping is already clear.** Try whitespace, a subtle surface difference, or an appropriate soft shadow before adding another border. Keep boundaries needed for input recognition, dense data, or meaningful separation; replacing every border with a shadow is not an improvement.

20. **Design the first-use empty state.** Explain what belongs here and offer a clear next action. Hide controls that have no purpose until content exists. Distinguish first use from filtered-out results, loading, errors, or missing permissions; preserve filters and recovery actions when they explain the empty result.

## Delivery and Verification

For a review, lead with the most consequential observed issues. For each, identify the element or location, the relevant rule ID, the user impact, and a concrete fix. Separate observations from assumptions; do not invent findings to fill all 20 rules.

For implementation, summarize what changed and why, then report verification and remaining limitations. Reuse semantic tokens and shared components so the improvement survives beyond one screen.

Before delivery, check the relevant items:

- [ ] The main action is easy to find; supporting actions do not compete with it.
- [ ] Groups remain clear in grayscale, with readable secondary text and meaningful labels.
- [ ] Content width, wrapping, and spacing work in the viewports checked within the task scope.
- [ ] Status meaning has a visible cue beyond color; measured text contrast meets the applicable target.
- [ ] Images and icons remain appropriate at their rendered sizes and crops.
- [ ] Icons follow project conventions, use Iconify when no library is specified, contain no emoji, and include custom SVG drawings only when necessary and explained.
- [ ] Empty and other relevant states explain what happened and what the user can do next.
- [ ] Findings and validation claims are supported by the supplied artifacts or checks actually performed.

Avoid cosmetic defaults applied without context: oversized headings, uniform full-width forms, equal emphasis on all buttons, redundant labels, borders around every group, arbitrary gradients, and empty tables with no next step. These are warning signs to investigate, not a ban on a visual style.

## Example Requests

- “Review this dashboard screenshot. Prioritize the three changes that would make its hierarchy clearer.” → Report located findings with rule IDs and concrete fixes; flag behavior that cannot be assessed from the image.
- “Polish this settings form using our existing components.” → Improve width, grouping, typography, and action priority in the current code. Verify the rendered form at the target viewport.
- “Design the contacts page before any contacts have been added.” → Provide a useful first-use state and primary action, with a distinct filtered-results state if filtering is in scope.

## Sources and Scope

An independently worded, practical synthesis of Long Hai's [人人都是 UI 设计师](https://x.com/longhaiqwe123/status/2106216781174251724), which presents 20 principles drawn from *Refactoring UI* by Adam Wathan and Steve Schoger. This skill summarizes the article, not the full book, and does not reproduce its comparison images. The workflow, verification steps, and contextual caveats are adaptations for agent use, not quotations or an official affiliation.

For the accessibility checks in rules 14–15, see W3C's [Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html). These checks cover only part of accessibility; they do not establish full WCAG conformance.
