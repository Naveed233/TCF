# Parléo design system

Source of truth for tokens: `src/lib/theme.ts`. Contrast pairs are enforced by `src/lib/__tests__/theme.test.ts`.

## Brand
- Parléo, tagline "Parle avec confiance." Mascot Coco (`src/components/coco.tsx`), wordmark (`src/components/logo.tsx`).
- Colour budget: crème/white grounds (~55 %), navy structure and headings (~25 %), French blue for actions (~12 %),
  Cocorico red as accent only (~5 %: Coco, the é in the wordmark, the underline), gold and mint for rewards (~3 %).
- Primary buttons are always French blue. Red is never used for body text or a primary action.

## Skills
Each skill has a colour (from the brand boards' feature tiles), used for its tab, its tile (soft tint + duotone icon),
selected chips/segments and secondary buttons, and its line on the Home route map:
Speaking red · Writing lavender · Reading gold · Listening sky blue.

## Type
Nunito ExtraBold (titles, big numbers), Nunito Bold (card titles, buttons, tab labels), Inter 400/500/600 (reading text).
Spread `...weight.x` (font family per weight); never set `fontWeight` (Android ignores it for custom fonts).

## Shape, depth, motion
Cards radius 20, buttons 12, chips pill. Raised cards use the soft warm `shadow.card`. Press feedback scales to 0.97 in
120 ms ease-out; entrances fade and lift 8 px in 220 ms; the route map draws in once (600 ms) and the current station
pings twice. All motion is skipped under reduced motion.

## Coco
Moods: happy (Bien joué !), thinking (Hmm… / Réfléchis !), encouraging (Tu peux le faire !), celebrating (Génial !),
determined (On continue !). Used on onboarding, Home, practice answers and AI feedback. Decorative: hidden from screen
readers; the speech bubble carries the words. Code-drawn stand-in; replace with illustrated artwork when it exists.

## Icons
Phosphor (MIT) from `@iconify-json/ph`, generated into `src/components/icon-data.ts` by `npm run gen:icons`.
Regular weight for controls, duotone for skill tiles and the active tab.
