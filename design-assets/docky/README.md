# Docky: how the mascot is built, and how to change him

Docky is DealDock's mascot. On the site he is the React component `src/components/docky/docky.tsx`: an SVG "cut-out rig" made of raster layers cut from the HD art, with small vector extras and CSS motion. This folder holds everything needed to rebuild him, add moods, add accessories or add poses.

![Every mood as the component draws it today](reference/moods.webp)

## Files

| Path | What it is |
| --- | --- |
| `source/Docky_Front_Pose_HD.png` | Front pose, 1778 × 2048. **Build input.** The body and the poster come from it. |
| `source/Docky_Wave_Pose_HD.png` | Wave pose, 1912 × 2048. **Build input.** Swapped in while Docky waves. |
| `source/Docky_Layers_Parts_HD.png` | Parts sheet, 2560 × 2028: hood, body, feet, arms, headphones, face screen, eyes, closed-eye arcs, mouths, blush. **Build input** for the face parts. |
| `source/Docky_*_Transparent.png` | The earlier export of the same three images. Not used by the build. Its parts sheet also has a grid of 15 face expressions (hearts, sunglasses, wink, stars…): use it as the reference when designing new moods. |
| `source/Docky_D_Emblem_Transparent.png` | The white "D" on Docky's chest, on its own. |
| `build.py`, `requirements.txt` | Cuts and measures the source art into the site's images and writes `rig.json`. |
| `rig.json` | The geometry `build.py` measured: eye and mouth positions, part sizes, wave placement. These numbers are hard-coded in `docky.tsx`. |
| `prompts.json` | Prompt templates for generating new Docky art (expressions, accessories, poses) that fits this rig. |
| `reference/moods.webp` | Every mood, the wave and a look direction, as rendered on 12 December 2026. Compare against it after any change. |
| `reference/rig-map.webp` | The 440 × 510 coordinate space with the eye and mouth anchors marked. |
| `reference/parts-sheet-map.webp` | The HD parts sheet with every part numbered the way `build.py` numbers them (orange: the parts in use). |
| `reference/expressions-map.webp` | The older parts sheet, numbered. The 15 face tiles on the right are designed expressions, including hearts (23), sunglasses (24), tears (25), angry (10, 17, 18), wink (4, 30) and stars (32). Start new moods from these. |
| `preview/page.tsx.example`, `preview/screenshot.mjs` | A temporary preview route that shows every mood, and a script that screenshots it into `reference/moods.webp`. |
| `public/docky/*.webp` | What the site ships (built by `build.py`). |
| `src/components/docky/docky.tsx`, `docky.module.css` | The component and its motion. |
| `.claude/skills/docky/` | The agent skill: steps, guardrails and copy-paste prompts. |

## The pipeline

```
source/*_HD.png ──► build.py ──► public/docky/*.webp  (body, wave, poster, avatars, face parts)
                          └────► rig.json ──► constants in docky.tsx (L, R, EY, MX, MY, P, wave <image>)
docky.tsx: <svg viewBox="0 0 440 540">
  shadow ellipse
  .bob (float) > .hop (lean toward the look point, breathe)
     .front  = docky-body.webp + headphone glows + .face (the mood's face, keyed so it fades in)
     .wave   = docky-wave.webp (shown instead of .front while wave is on)
     .extra  = the mood's floating extra: ? / thinking dots / rays / confetti / zz
```

### What `build.py` does

1. **Normalises the art.** The exports are about 98% opaque inside, so alpha is lifted to solid. Each pose is cropped to its bounding box and scaled by `S = 936 / 1788`, so the character is 936 px tall on an 880 × 1020 canvas. That canvas is 2× the component's 440 × 510 space, with the feet on `FLOOR = 986`.
2. **Finds the face.** It looks for the dark blobs inside the face screen of the front pose: the two biggest tall ones are the eyes, the third is the mouth. Their centres become `eyes` and `mouth` in `rig.json`, halved into the 440 × 510 space.
3. **Wipes the face screen.** It fits a smooth polynomial colour model to the cream screen, flags every pixel that differs (the features plus their soft 3D shadows), refits four times, then repaints a squircle well inside the rim with the model, blended softly. The result, `docky-body.webp`, is the front pose with a blank, still-shaded face, which the component draws faces on.
4. **Aligns the wave pose.** It uses the same scale, puts the feet on the same floor and centres them on the front pose's feet. The offset and size go into `rig.json` as `wave`.
5. **Cuts the face parts.** It labels every blob on the HD parts sheet, scales the sheet so the open eye matches the pose's eye height, and saves blobs 2 (eye), 5 (arc), 11 (mouth-open), 16 (mouth-small) and 19 (blush) as `face-*.webp`. Their half-sizes go into `rig.json` as `parts`. Blob numbers are in `reference/parts-sheet-map.webp`.
6. **Ships web sizes:**

   | File | Width |
   | --- | --- |
   | `docky.webp` | 480 |
   | `docky-sm.webp` | 128 |
   | `docky-xs.webp` | 64 |
   | `docky-body.webp` | 600 |
   | `docky-wave.webp` | 600 |

   The component scales the images itself, so only the file sizes change.

Rebuild:

```bash
pip install -r design-assets/docky/requirements.txt
python design-assets/docky/build.py tmp/docky-build    # inspect first
python design-assets/docky/build.py public/docky       # then ship
```

**Verified on 12 December 2026:**
- `rig.json` comes out identical to the constants in `docky.tsx`, and the five face parts are pixel-identical to `public/docky`.
- The resized images differ from the live ones by about 1–3/255 on average when shown on the page background, which is compression noise.

If you only change code (a new vector mood or accessory), you don't need to rebuild.

## The coordinate system

![Rig map](reference/rig-map.webp)

| Name in `docky.tsx` | Value | What |
| --- | --- | --- |
| `L`, `R`, `EY` | 167.5, 275, 211 | Eye centres |
| `MX`, `MY` | 222.8, 231 | Mouth top-centre |
| `P.eye` | 35.5 × 52.5 | Part size, half the pixels of `face-eye.webp` (it's 2× art) |
| `P.arc` | 57.5 × 26 | Closed-eye arc |
| `P.open` | 64 × 47 | Open mouth |
| `P.small` | 43 × 24 | Small mouth |
| `P.blush` | 49 × 30 | Blush |
| `EYE`, `MOUTH`, `TONGUE` | `#15171C`, `#1E0904`, `#F7562A` | Colours for vector features, so they match the raster parts |
| Stroke | `stroke` preset | 7 px wide, round caps and joins; brows use 6, mouths 5 |

Other fixed points:
- The headphone glows are circles at (24, 236) and (414, 236).
- The shadow ellipse is centred at (220, 508).
- The `.extra` layer pops in from (360, 90), top right.
- The SVG is 540 tall, so the shadow has room below the 510-tall body.

## The component

```tsx
<Docky mood="thinking" wave={false} look={[-0.8, 0.6]} className={s.myDocky} />
```

- **`mood`** is one of the `DockyMood` union. It picks the face from `FACES` and the floating extra from the `.extra` group.
- **`wave`** swaps the front pose for the wave pose, with a squash-in and a rocking motion.
- **`look`** turns the head, as `[x, y]` from -1 to 1 with y pointing up. The face shifts up to 12 px and the body leans 1.6°. Leave it out to follow the pointer on desktop; it centres on touch screens.
- **`className`** sets the size. The box keeps a 440 / 540 aspect ratio.
- Docky is decorative: `aria-hidden`, with no text to read out.

**Motion** (`docky.module.css`):
- **Idle:** a 3.6 s float with a matching shadow, a breath, a blink every 5 s and a pulsing headphone glow.
- **Mood change:** the new face fades in over 0.25 s and the extra pops in.
- **Hop and jump:** `excited` and `laughing` hop once; `celebrating` jumps twice.
- **Reduced motion:** with `prefers-reduced-motion`, everything stops. Any new animation must be added to that list.

## The moods today

| Mood | Face | Extra | Used on the site |
| --- | --- | --- | --- |
| happy | eye parts, open mouth | none | hero hello beat, default |
| laughing | arc parts, open mouth, blush | rays; hop | hero, after a valid handle |
| celebrating | arcs, bigger open mouth, blush | confetti; double jump | hero cheer, story step 5 |
| excited | vector `> <` eyes, open mouth, blush | rays; hop | hero card done |
| curious | eyes a touch bigger, vector O mouth | `?` | hero, message arriving |
| surprised | bigger eyes, bigger O mouth | rays | story step 1 |
| thinking | eyes up and right, one raised vector brow, small vector smile | thinking dots | hero reading, story step 3, 404 page |
| focused | slightly smaller eyes, flat vector brows and mouth | none | story step 2, hero error |
| love | vector hearts, small mouth part, blush | none | not used yet |
| wink | one arc, one eye, small mouth | none | story step 4 |
| sad | vector closed eyes, worried brows, frown | none | not used yet |
| sleepy | flipped arcs, small vector mouth | `zz` | story before the alert |

Static uses of the images:
- `docky.webp`: blog article pilot card, control bento.
- `docky-sm.webp`: roster.
- `docky-xs.webp`: inbox and phone mock-up avatars.
- `docky-wave.webp`: share images (`og-image.tsx`).

## How to add or change a mood

Add the name to the `DockyMood` union and add its face to `FACES`. TypeScript makes the two go together. Then pick the cheapest way to draw the face that looks right:

1. **Combine existing parts** with `<Eyes s dx dy />`, `<Arcs flip />`, `<Open s />`, `<Small />`, `<Blush />`, `<O s />`, or a single `<Part src x y size s flip />`. For example, `wink` is an arc plus one eye plus the small mouth.
2. **Add vector strokes** with the `stroke` preset and the `EYE` / `MOUTH` colours, positioned from `L`, `R`, `EY`, `MX`, `MY`. Brows usually sit about 40–56 px above `EY`. `excited`, `thinking`, `focused` and `sad` work this way.
3. **Add a new raster part** when vector strokes would look flat next to the 3D art (glossy eyes, tears, sparkles):
   1. Find it on the parts sheet (`reference/parts-sheet-map.webp`), or generate a new sheet with `prompts.json` → "expression-parts-sheet".
   2. Add `name: blobNumber` to the dict in `build.py`. For a new sheet, load it the same way as `Docky_Layers_Parts_HD.png`, with the same scale `k`.
   3. Rebuild, then add the half-size from `rig.json` to `P`.
   4. Draw it with `<Part src="name" … />`.

If the mood needs a floating extra, add it to the `.extra` group (`{mood === "x" && …}`), and add a bespoke animation to the reduced-motion list.

A tested example, rendered and type-checked on 12 December 2026, then removed because nobody asked for it:

```tsx
// union: … | "celebrating" | "cool";
cool: <><g fill="#15171C"><rect x={L - 34} y={EY - 22} width={68} height={42} rx={14} /><rect x={R - 34} y={EY - 22} width={68} height={42} rx={14} /><rect x={L + 30} y={EY - 14} width={R - L - 60} height={8} rx={4} /></g><path d={`M${L - 22} ${EY - 12} L${L - 6} ${EY - 12}`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.7} /><Small /></>,
```

## How to add an accessory

- **Worn items** (sunglasses, a hat, a headset mic) go on the face layer if they sit on the face, so they follow the head turn. Items that sit on the body or hood go inside `.front`, after the face. Those also need a version for the wave pose, or they must be hidden while `data-wave` is on.
- **Held or floating items** (a phone, a coin, a heart, a speech bubble) go in `.extra`, which pops in from the top right.
- **Vector or raster.** Simple shapes can be vector. Anything that has to match the 3D look should be a raster image:
  1. Generate it with `prompts.json` → "accessory-sheet".
  2. Cut it with `build.py`, the same way as the parts.
  3. Save it as `public/docky/acc-<name>.webp` at 2× and draw it as `<image href="/docky/acc-<name>.webp" …>` in 440 × 510 coordinates.
- **Accessory or mood?** If an accessory belongs to one mood, draw it inside that mood. If it should combine with any mood, add a prop (for example `accessory?: "sunglasses" | …`) and render it in the right layer.

## How to add a pose

A pose is a whole new body (pointing, thumbs up, holding a phone). Waving is the only pose today.
1. Generate it with `prompts.json` → "full-body-pose". Use the same camera, scale and lighting as `Docky_Front_Pose_HD.png`, on a transparent background.
2. Add a block to `build.py` that copies the wave block (scale `S`, feet on `FLOOR`, centred on the front pose's feet). Write `docky-<pose>.webp` and its `[x, y, w, h]` to `rig.json`.
3. In `docky.tsx`, add a prop or data attribute and an `<image>` beside the wave one. In the CSS, hide `.front` and show the new image the way `[data-wave]` does, with a squash-in.
4. If the pose's face should change with moods, wipe its face screen the way `build.py` wipes the front pose, and add its own eye and mouth anchors.

## Checking your change

1. **Preview page.** Copy `preview/page.tsx.example` to `src/app/docky-preview/page.tsx` and add your mood to its list. Run `npm run dev`, open `http://localhost:3000/docky-preview`, and compare it with `reference/moods.webp`. `node design-assets/docky/preview/screenshot.mjs <url> <out.webp>` takes the same shot with reduced motion on, so every mood shows its settled pose.
2. **On the page.** Check the hero (hello, reading, done), the story steps, and the 404 page, on desktop and at 390 px.
3. **Code.** Run `npx tsc --noEmit` and `npx eslint src/components/docky`.
4. **Clean up.** Delete the preview route before committing.
5. **Reference sheet.** If you added or changed a mood, regenerate `reference/moods.webp` with `node design-assets/docky/preview/screenshot.mjs` (the defaults write that file).

## Brand guardrails

- Keep his colours: orange `#FF7A1A` family body, cream face screen, dark brown headphones with an orange glow, and the white D.
- Don't redraw the body in code. Body changes come from new source art through `build.py`.
- Keep moods friendly. Even `focused`, used for possible scams, is wary rather than angry. No horror, no mockery, nothing aimed at real people or brands.
- One extra per mood, kept small and in the top-right zone, so it never covers the face.
- Keep the shipped files small: the body and wave are about 30–36 KB, the face parts about 3–5 KB.

## History

1. **Before 25 November 2026.** The first rig (`rig.py`, an earlier session) cut Docky from a single front cutout and moved a separately cut arm to wave.
2. **25 November 2026.** Replaced by this HD rig (`build.py`) from the HD asset pack: a wiped face screen with real face parts from the sheet, and the wave pose swapped in whole instead of a rotated arm.
3. **28 November 2026.** The images were resized for PageSpeed, and the 64 px `docky-xs.webp` avatar was added.
4. **30 November 2026.** Story step 4 switched from "focused" to "wink".
5. **12 December 2026.** `build.py` was recovered from the session log, made to take paths and ship web sizes, and checked against the live files.
