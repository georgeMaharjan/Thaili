# Thaili brand guideline

Thaili (थैली, "pouch") is a calm, trustworthy place to see your money. The brand should feel like a well-kept
ledger on warm paper: quiet surfaces, clear numbers and one confident red that points to what you can do.

Every value below is a token in `src/app/globals.css`. Screens use the tokens (`bg-surface`, `text-ink-2`,
`var(--action)`…), never raw hex.

## Logo

- The mark is the drawn pouch (`public/thaili-mark-line.png`), white on a Thaili Red rounded square for the app icon,
  or red line art on light surfaces.
- The wordmark pairs **Thaili** in Baloo 2 Bold with **थैली** beside it. Keep both scripts together on first-run
  screens; in-app headers may use the mark alone.
- Leave clear space of at least half the mark's width around it. Don't recolour, stretch, outline or add effects.

## Colour

Use roughly **60 / 30 / 10**: paper surfaces, ink and navy, then red.

| Role | Token | Light | Dark | Use for |
| --- | --- | --- | --- | --- |
| Canvas | `--canvas` | `#FDF8EC` | `#1C2330` | Screen background |
| Surface | `--surface` | `#FFFEFA` | `#242C3A` | Cards, sheets, fields |
| Line | `--line` | `#E6DDCC` | `#364152` | Borders and dividers |
| Ink | `--ink`, `--ink2`, `--ink3` | `#221E19` → `#6B6153` | `#E6E0D5` → `#B8BEC7` | Text, strongest to quietest |
| Thaili Red | `--brand`, `--action` | `#C93538` | `#C93538` / `#EE9393` | Logo, the one primary button, add button, active tab, a highlighted data point |
| Navy | `--navy` | `#2B3A4A` | `#AABBCD` | Current-period data, secondary emphasis |
| Hero | `--hero`, `--onHero` | `#2B3A4A` / white | `#2F3D52` / `#F3EEE4` | The money summary card (total balance) |
| Positive | `--pos` | `#1E7A5E` | `#A9C2E6` | Income, under budget, saved |
| Warning | `--warn`, `--warnInk` | `#B4721F` / `#8A5710` | `#D6A862` | Over budget, needs attention |
| Tints | `--tintR/G/N/W` | soft fills | soft fills | Icon tiles and status backgrounds behind their colour |

Rules:

- **Red means "act" or "this one".** Keep it to the brand mark, the primary action on a screen, the active tab and
  at most one highlighted value in a chart. Don't use red for large surfaces, and never to mean a loss; losses
  and overspending use the warning colour.
- **Big money surfaces are navy, not red.** The total balance card uses `--hero`, so the red add button and
  primary buttons stay the brightest things on screen.
- Text on a colour must reach WCAG AA (4.5:1 for body text). White on Hero, Thaili Red and Navy passes.
- Green and amber are for meaning (good, needs attention), not decoration.

## Typography

- **Baloo 2** (`font-display`) for headings, amounts and the wordmark. Amounts use tabular figures (`tabular-nums`).
- **Mukta** (`font-sans`) for everything else; it covers English and Devanagari in one family.
- Sizes come from one scale: 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 44, 52, 60 px (enforced by
  `src/lib/scale.check.ts`). Body text is 14–16 px; captions 12–13 px; the hero balance 36 px or larger.
- Labels above numbers are 12 px uppercase with letter spacing, in the quietest ink.

## Shape and space

- Radius: 20 px for cards and the hero card (`rounded-card`), 12–16 px for tiles and fields, 7–10 px for chips and
  bars, full round for pills.
- Spacing steps: 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10 (× 4 px × the user's Spacing setting).
- Cards share one style: `CARD` in `src/components/ui.tsx` (surface, 1 px line border, soft `--shadow`).
- Touch targets are at least 44 px tall.

## Data visualisation

- Bars and lines are ink-quiet by default (`--barDim`), with the current period in navy and only the single
  standout value in red.
- Income is green, spending is navy. Gridlines are dashed `--line`; axes use 12 px quiet ink.
- Every chart has a text summary for screen readers (`aria-label`).

## Bank and wallet logos

Use the bundled logo (`public/logos/<key>.webp`) on a white tile with a 1 px line border. Without a logo, show the
institution's monogram on a surface tile. Never redraw or recolour another institution's logo.

## Voice

- Plain, warm and short. Say what happened and what to do: "Rs 2,000 left for the next 6 days".
- Every string exists in English and Nepali; amounts are written `Rs 1,23,456` with Nepali digit grouping.
- Never shame spending. Prefer "Heading over" to "You overspent".
- Notifications are rare and useful: one non-urgent nudge a day at most.
