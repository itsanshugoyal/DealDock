---
name: docky
description: Change DealDock's mascot Docky. Add or edit a mood or expression, add an accessory (sunglasses, hat, phone, coin), add a pose, rebuild his images from the source art, generate new Docky art with an image model, or port Docky into another app. Use for any request that mentions Docky, the mascot, his face, emotions, moods, expressions, poses or accessories, or the files src/components/docky/*, public/docky/* or design-assets/docky/*.
---

# Docky

Docky is a React component, `src/components/docky/docky.tsx`: an SVG cut-out rig built from raster layers cut from HD art, plus small vector extras and CSS motion.

**Read `design-assets/docky/README.md` first.** It holds the pipeline, the coordinate system, every mood and how it's drawn, and the history. Look at `design-assets/docky/reference/moods.webp` to see him as he is now.

## Before you start
- Work in a git worktree from `origin/main` (repo rule). Docky changes are design: push a branch and open a PR for a founder to review.
- **Decide which kind of change it is.** Pick the cheapest one that looks right next to the 3D art:

| Request | Do this | Rebuild images? |
| --- | --- | --- |
| A new or changed mood made of existing eyes, arcs, mouths and blush | Edit `FACES` only | No |
| A mood that needs new shapes (brows, `> <` eyes, a frown, hearts) | Vector strokes in `FACES`, using the `stroke` preset and the `EYE` / `MOUTH` colours | No |
| A mood that needs glossy 3D features (tears, sparkle eyes, a new mouth) | New raster parts: art, then `build.py`, then `<Part>` | Yes, parts only |
| A floating extra (?, dots, hearts, coin) | `.extra` group, vector or `<image>` | Only if raster |
| A worn accessory (sunglasses, hat) | Face layer if it sits on the face, `.front` if it sits on the body | Only if raster |
| A new pose (pointing, thumbs up) | New full-body art, a `build.py` block like the wave, then a swap like `data-wave` | Yes |
| A different body, colours or proportions | New source art, then `build.py`. Never redraw the body in code. | Yes |

## Steps

### A mood
1. Add the name to the `DockyMood` union and its face to `FACES` in `docky.tsx`. TypeScript won't compile until both exist.
2. Build the face from `<Eyes s dx dy />`, `<Arcs flip />`, `<Open s />`, `<Small />`, `<Blush />`, `<O s />` and `<Part src x y size s flip />`. Use vector paths positioned from `L`, `R`, `EY`, `MX`, `MY`. Brows sit 40–56 px above `EY`.
3. For designed references, check `reference/expressions-map.webp`: hearts, sunglasses, tears, stars, angry and wink are already drawn there.
4. An optional extra goes in the `.extra` group (`{mood === "x" && …}`). Keep it small and top right, around (360, 90).
5. Add any new animation to the `prefers-reduced-motion` list in `docky.module.css`.
6. To use the mood, pass it where Docky is rendered: the hero (`hero.tsx` mood logic), the story (`story-phone.tsx` `MOODS`), or the 404 page.

### A raster part or accessory
1. Get art: an existing sheet (`reference/parts-sheet-map.webp`, `reference/expressions-map.webp`), or a new one from `prompts.md` here and `design-assets/docky/prompts.json`. A new sheet must include one eye that matches the existing eye, because `build.py` scales a sheet by the eye's height.
2. Save the art in `design-assets/docky/source/`.
3. Number its parts:

   ```bash
   python design-assets/docky/build.py --map design-assets/docky/source/<sheet>.png tmp/map.webp
   ```

4. Add `"name": number` to the parts dict in `build.py`. For a new sheet, load it like `Docky_Layers_Parts_HD.png` and use the same scale `k`.
5. Rebuild into a scratch folder, check the new file, then into `public/docky`:

   ```bash
   python design-assets/docky/build.py tmp/docky-build
   python design-assets/docky/build.py public/docky
   ```

6. Copy the part's half-size from `rig.json` into `P` in `docky.tsx`, and commit the updated `rig.json`.
7. Draw it: `<Part src="name" x={…} y={…} size={P.name} />`, or for an accessory `<image href="/docky/acc-<name>.webp" …>`, in 440 × 510 coordinates.
8. Only the new files should change. `git status public/docky` must not show the existing body, wave or poster changed unless you meant to rebuild them.

### A pose
Follow README "How to add a pose": new art from `prompts.json` → "full-body-pose", then a `build.py` block copied from the wave block, then an `<image>` plus a data attribute and a CSS swap mirroring `[data-wave]`.

## Check before you commit
1. Copy `design-assets/docky/preview/page.tsx.example` to `src/app/docky-preview/page.tsx`, add the new mood to its `MOODS`, run `npm run dev` and open `/docky-preview`.
2. Compare with `reference/moods.webp`. Nothing that you didn't touch should change.
3. Check the real places: the hero's hello, reading and done beats; the five story steps (desktop and 390 px); the 404 page. Check reduced motion too.
4. Run `npx tsc --noEmit` and `npx eslint src/components/docky`.
5. Regenerate the reference with `node design-assets/docky/preview/screenshot.mjs` (dev server running), then **delete `src/app/docky-preview`**.
6. Commit the component, any new `public/docky` files, `design-assets/docky` changes (art, `build.py`, `rig.json`, reference) and README updates, including the moods table if you added one.

## Guardrails
- **Same character.** Keep the orange body, cream face screen, brown headphones with an orange glow and the white D. New art must match `source/Docky_Front_Pose_HD.png`'s camera, scale and lighting.
- **Friendly.** Moods can be wary, sleepy or sad, never angry at the reader, scary or mocking. Nothing aimed at real people or brands.
- **Decorative.** Docky stays `aria-hidden`. Never put information only in his face.
- **Small files.** Face parts about 3–5 KB, body and wave about 30–36 KB. Ship web sizes through `build.py`, never the 2× masters.
- **No body edits in code.** Body, hood, arm and colour changes come from source art through `build.py`.
- Keep `rig.json` and the constants in `docky.tsx` in step.
