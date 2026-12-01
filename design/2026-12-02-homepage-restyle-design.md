# Homepage restyle: elegant hero, playful sections

**Why:** the owner finds the live homepage boring because every section uses the same white boxes. The goal is more visual variety while staying on brand. The owner picked from mockups (`.superpowers/brainstorm/.../homepage-mix.html`): **hero from "Soft & elegant", all other sections from "Playful"**.

**Copy change (owner):** remove "Handmade in Taytay, Rizal." from the hero lead. The location then appears only in the footer.

**Non-goals:** no other wording, section order, links or data changes. Products, prices and icons still come from `order-form/products.js`, `icons.js` and `shared.js`. No new libraries or images.

## Approaches
- **A. Playful everywhere.** Rejected by the owner for the hero.
- **B. Soft & elegant everywhere.** Rejected by the owner for the sections.
- **Mix (chosen):** a calm first impression, then colour and shape below.

## Design (CSS/HTML only, `docs/index.html`, `docs/home.css`, `docs/home.js`)
- **Hero (B):** cream background. Headline in ink with "in one place" in pink (`<em>`). Lead line, the two buttons, and a thin pink wavy line under the buttons (inline SVG).
- **Our work (A):** arch-topped frames (`border-radius: 999px 999px 14px 14px`) in brand tints with white borders and a soft shadow. Every second frame is taller, giving a staggered "fanned suite" look. Real photos fill the frames later (object-fit cover).
- **What we do (A):** a sage-tinted band (`#EEF4E2`) with rounded top corners. Each service is an icon in a white circle with a title and short text, with no card boxes. 2 columns on phones, 4 on desktop.
- **How it works (A):** a vertical timeline with a dashed blush line and numbered dots in rotating tints. On desktop it becomes a horizontal row of 6.
- **Our products (A):** same tappable tiles, but each tile gets a rotating brand tint (blush, sage, aqua, sun, tangerine) instead of white.
- **Ready to start? (A):** a full-width band in button pink `#D42A63` (white text passes AA at 4.87:1; logo pink `#ED3A74` would only reach 3.85:1). It has a scalloped top edge, a white primary button and a white-outline secondary button.
- **Footer:** unchanged.

**Constraints kept:** no horizontal scroll at 320/375 px. Text contrast meets AA. The no-JS fallbacks stay. Existing tests in `tests/home.check.js` must still pass, updated only where a selector changes.
