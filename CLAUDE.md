# recipes

Recipes adapted from their sources, written the way Visnu follows them while cooking. A Vite
site. The plugin in `vite.config.js` renders each `recipes/<slug>/index.md` as the page at
`/<slug>/`, and renders the index at `/`. `recipes/index.md` is the index's introduction for strangers, so
keep it in step with the rules below. `pnpm build` makes one HTML entry per recipe, so Vite
bundles `style.css`, `recipe.js` and the diagrams. `pnpm dev` reloads on a Markdown edit.

## Writing a recipe

- One step per numbered item. Each step opens with a bold imperative ("**Salt the bird.**"),
  then short sentences in the order you do them. Ingredients go in the step that first uses them.
  Give an ingredient in grams when its weight is known: from the source, or a standard
  conversion (butter at 14 g per tablespoon, sugar at 200 g per cup, flour at 140 g per cup).
  When the source weighs small amounts like yeast and salt, keep its grams. Scaled grams round to
  the half gram. A small amount without a source weight stays in ml. Otherwise give volumes in
  ml and L. Meat goes in lb.
- A step's `- ` lines are its ingredients. They show beside the step. Order them so the step is
  easy to follow and to measure, by judgement. Ingredients added at different times go in the
  order the step uses them. Ones that go in together are grouped by how you measure them:
  weighed ones heaviest first, then spoon measures from largest to smallest. Dry spoon measures
  go before wet ones, so one spoon does all of them. Something to prep first (shave, chop) leads.
- `[…]` right after the number is the step's timing, in the corner. Day-of times count back from
  serving (`−2:40`). Earlier steps use days (`1–3 days ahead`).
- Wrap every quantity that scales in braces: `{15 ml} oil`, `{3} large onions`. Numbers outside
  braces never change: temperatures, times, pan sizes.
- `yield:` in the frontmatter is the base amount and its unit (`10 lb turkey`, `4 servings`). The
  page's input scales every braced quantity by the ratio, and keeps it in `?yield=`.
- A sauce or side that stands on its own gets a `## ` section with its own steps, numbered from 1,
  after the main recipe. Each run of steps gets its own "All ingredients" list. The yield scales
  the whole page.
- `group:` in the frontmatter is the recipe's heading on the index.
- An image on its own line becomes a figure. Diagrams sit beside `index.md` as SVG.
- The last paragraph credits the source with links.

## Doneness

Cook to temperature, not time, especially meat. Visnu has Meater wireless probes (two Duos, four probes).

- Anything thick enough to hold a probe gets one: roasts, whole birds, pork shoulder or neck,
  thick steaks. Give the probe its own step before the cook. Say where it goes: which end,
  the angle, how deep, and what bone to stay clear of. Add a diagram when placement is tricky.
- Give the target the probe is set to. Pull on the Meater's remove-from-heat alert, which
  accounts for carryover during the rest.
- Keep the source's time as an estimate beside the target.
- Thin things (skewers, cutlets) and baked goods get an instant-read check instead.

## Adapting

Keep the source's method. Add the guidance it leaves out: what to look for, why a step matters,
how to place a probe, what to do when timing slips. Tweaks from cooking it go straight into the
steps.
