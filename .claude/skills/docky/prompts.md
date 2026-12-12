# Docky prompts

Copy-paste briefs for an agent or an app. Fill in the `{{…}}` parts. Every brief assumes the agent can read this repo. If it can't, attach `design-assets/docky/README.md`, `src/components/docky/docky.tsx`, `docky.module.css` and `design-assets/docky/reference/*.webp`.

## 1. Add a mood (code only)

```
Add a "{{mood}}" mood to Docky, DealDock's mascot. Follow .claude/skills/docky/SKILL.md and design-assets/docky/README.md.
Look: {{eyes, brows, mouth, blush, any floating extra — e.g. "eyes looking up at a floating gold coin, small open smile, coin pops in top right"}}.
Use it in: {{where, e.g. "story step 5 instead of celebrating" or "nowhere yet, just add it"}}.
Rules: draw the face from the existing parts or vector strokes in the 440x510 rig coordinates (L, R, EY, MX, MY). Keep him friendly and on-brand. Add any new animation to the reduced-motion list.
Check: render every mood on the temporary /docky-preview route, compare with design-assets/docky/reference/moods.webp, then check the hero, the story steps and the 404 page at desktop and 390px. Run tsc and eslint, regenerate the reference sheet, delete the preview route, and open a PR with screenshots.
```

## 2. Add an accessory

```
Give Docky a {{accessory}}, {{worn on the face / worn on the hood or body / floating beside him}}, {{for the "{{mood}}" mood only / as an optional prop that works with any mood}}.
Follow .claude/skills/docky/SKILL.md ("A raster part or accessory") and README "How to add an accessory".
If it must look 3D, generate art with design-assets/docky/prompts.json → "accessory-sheet", save it in design-assets/docky/source/, cut it with build.py into public/docky/acc-{{name}}.webp, and place it in the right layer. Otherwise draw it as vector.
It must not cover his eyes unless it is eyewear, and it must not break the wave pose (hide it or give the wave its own placement).
Check as for a mood, and include before/after screenshots in the PR.
```

## 3. Add a pose

```
Add a "{{pose}}" pose to Docky ({{description, e.g. "pointing up and right at a card"}}), used {{where}}.
Generate the art with design-assets/docky/prompts.json → "full-body-pose", attaching source/Docky_Front_Pose_HD.png and source/Docky_Wave_Pose_HD.png. Save it as design-assets/docky/source/Docky_{{Pose}}_Pose_HD.png.
Add a build.py block that copies the wave block, so it has the same scale and its feet on the same floor. Then show it in docky.tsx and docky.module.css the way [data-wave] swaps the wave pose in.
Check that he doesn't jump in size or position when the pose swaps: compare the feet and shadow with the front pose.
```

## 4. Port Docky into another app (for example dealdock-app)

```
Bring Docky, DealDock's mascot, into this app from the DealDock website repo.
Copy these unchanged:
- src/components/docky/docky.tsx and docky.module.css (a React client component; CSS Modules)
- public/docky/docky-body.webp, docky-wave.webp and face-*.webp, served at /docky/
- docky.webp, docky-sm.webp and docky-xs.webp only if the app needs static images
If the app serves static files from another path, change the /docky/ hrefs in docky.tsx in one place.
The CSS uses var(--font-geist-sans) for the ? and zz extras, with a system-ui fallback.
Use it as <Docky mood="happy" look={[0, 0]} className={…} /> and size it with className. The box keeps a 440/540 aspect ratio.
Keep it aria-hidden and keep the reduced-motion rules. To add moods later, follow .claude/skills/docky/SKILL.md in the website repo, and copy the changed files back.
```

## 5. New art from an image model

Use `design-assets/docky/prompts.json`. It holds the character description, the rules (transparent background, same camera and lighting, separated parts, at least 2048 px) and four templates:

| Template | Makes | Saved as |
| --- | --- | --- |
| `expression-reference` | Docky with a new face, to agree the look | `source/Docky_Expression_<mood>_Ref.png` |
| `expression-parts-sheet` | Isolated face features to cut | `source/Docky_Parts_<set>.png` |
| `accessory-sheet` | Isolated accessories to cut | `source/Docky_Accessories_<set>.png` |
| `full-body-pose` | A new whole-body pose | `source/Docky_<Pose>_Pose_HD.png` |

Always attach the source PNGs the template lists, and check the result against `reference/moods.webp` before cutting it.

For example, `expression-parts-sheet` with its placeholders filled:

> A parts sheet in exactly the same style as the attached Docky_Layers_Parts_HD.png: separate, isolated face features for Docky, each floating on its own with clear transparent space around it, laid out in a tidy grid. Draw them at the same scale as the eyes and mouths on the attached sheet, and in the same glossy 3D material and lighting. Include: one open glossy eye matching the attached eye exactly (for scale), a pair of worried brows, a single teardrop, a pair of star-shaped sparkle eyes, a gasp mouth. Front view, no face screen behind the features, transparent background, no labels, no text.
