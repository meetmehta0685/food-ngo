# Design

**The Swept Threshold.** Every rescue is drawn as one continuous kolam line threaded through a dot lattice, from donor to verified handover. The public face is a dark laterite threshold with rice-flour dots. Working screens are the same line in ash ink on a calm limewash sheet.

Colours, radii and fonts are tokens in [`app/globals.css`](app/globals.css); shared controls are in [`components/ui`](components/ui). This file holds the rules they cannot express.

## Colour

- **Kumkum red** (`primary`) is the only accent a control may be filled with. Secondary actions are ink outlines or ghost buttons; a pressed toggle is solid ink.
- **Turmeric** (`warning`) marks what is live or new. **Leaf green** (`success`) marks what was delivered. Neither is decoration.
- **Danger** (`destructive`) is for errors and urgent deadlines, as text or a light tint.
- State is never colour alone: done is a filled dot, live a ringed dot, pending a hollow ring, each with text for screen readers.
- There are two grounds: laterite (`threshold`) for the landing header, hero and footer, limewash (`background`) for everything else. There is no dark theme.

## Type

- Eczar for headings and large figures, Mukta for everything read or operated. Both cover Devanagari.
- Times, distances, counts and codes use tabular figures.
- No kicker labels above headings, and no uppercase letter-spaced labels.

## Layout

- Working screens are one centred column up to 72rem; the landing page runs its grounds full-bleed.
- Records are rows separated by hairlines, not grids of tiles. Summary numbers sit in one ruled strip.
- Detail screens put the main region on the left and one context column on the right, collapsing below `lg`.
- Surfaces are flat. Only things that float (the menu, the map controls) and the sign-in card have a shadow.
- Fields and default buttons are 44px tall on phones and 40px from `sm`.

## The kolam

`KolamRoute` is the only motif and always plots real stages: `hero` on the landing page, `list` with labels, `strip` above a timeline. The solid line covers only the stages reached; a faint dotted line shows the rest. The dot lattice appears where a kolam is drawn and behind empty states, nowhere else. The hero draws itself once, and not at all for people who prefer reduced motion.
