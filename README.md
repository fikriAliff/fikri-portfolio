# Fikri Aliff: interactive portfolio

Nuxt 4 + Tailwind v4 + TresJS (Three.js for Vue). Three ways to explore the same resume:

| Route | Mode |
|---|---|
| `/` | Landing page + mode picker |
| `/gallery` | Professional: five rooms walked in order (Welcome → Education → Experience → Projects → What's next), joined by doorways with a numbered sign over each. Opens with a guided tour; scroll / ← → / swipe steps one work at a time; chips jump between rooms. Projects hang as a print plus their screenshots; click a thumbnail to enlarge |
| `/coaster` | Thrill: ride the timeline from studies to today. The sky goes from morning to night, there's a loop before the current job, and the track ends unfinished in the night sky (future goals) |
| `/resume` | Plain, server-rendered resume for recruiters and SEO |

The plan and roadmap are in [PLAN.md](PLAN.md).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run generate   # static site in .output/public (deploy to Vercel/Netlify)
```

Use Node 24 LTS (`.nvmrc`). Node 23 works but Nuxt warns that it is unsupported.

Landing and resume pages are dark by default with a light toggle (remembered per visitor). The Gallery always stays light.

## Edit your content, not the 3D code

Everything comes from `content/*.yml`:

- `profile.yml`, `experience.yml`, `education.yml`, `projects.yml`, `skills.yml`, `future.yml`

Any value starting with `TODO` is hidden on the site until you fill it in.

## Adding project screenshots

1. Put images in `public/images/projects/<project-id>/` (landscape ~16:10 works best).
2. List them under that project's `images:` in `content/projects.yml`.
3. Up to 4 hang on the gallery wall next to the project; all of them show as thumbnails in the panel.

The Dental Appointment System screens are recreated mockups made by `scripts/dental-mockups.py`
(`python3 scripts/dental-mockups.py` regenerates them). Swap in real screenshots if you have them and delete `images_note`.

## Where things live

- `app/components/gallery/GalleryScene.vue`: gallery room, frames and walking controls
- `app/components/coaster/CoasterScene.vue` + `app/utils/coasterWorld.ts`: track generation (one station per timeline entry), ride physics, stations, sky
- `app/components/ui/InfoPanel.vue`: the side panel shared by both modes
- `app/composables/useResume.ts`: loads and links the YAML content

## Art pass (Blender)

The scenes currently use procedural placeholder geometry. Replace them piece by piece with GLBs in `public/models/`:
gallery shell (baked lighting), coaster cart, station buildings and landscape. Keep `.blend` sources in `/blender`.
Compress with `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress ktx2`.
