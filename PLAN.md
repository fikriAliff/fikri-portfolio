# Interactive 3D Portfolio: Gallery, Scuba Dive and (later) Coaster

## Context
You want a portfolio site that works like a game instead of a normal scrolling page. It has two modes:
1. **Professional / Art Gallery**: visitors walk through a 3D gallery. Each room covers one area: work experience, education or projects.
2. **Fun / Roller Coaster**: visitors ride a track that passes your timeline from studies → each company → your current role → future plans.

You already work in Nuxt/Vue + Tailwind, so the stack keeps that and adds a Vue-native 3D layer on top.

---

## Recommended stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Nuxt 4** (static output with `nuxt generate`) | You already know it; static hosting is free and fast |
| 3D rendering | **TresJS** (`@tresjs/core` + `@tresjs/nuxt`) | Three.js written as Vue components. You build 3D scenes the same way you build Vue templates |
| 3D helpers | **@tresjs/cientos** | Ready-made controls, text, glTF loader, environment maps and HTML-in-3D |
| Post-processing | **@tresjs/post-processing** | Adds bloom, vignette and depth of field. This is the biggest single upgrade to how polished the site looks |
| Animation | **GSAP** (CameraPath, ScrollTrigger optional) | Smooth camera moves, coaster speed easing and UI transitions |
| Collision (gallery) | Simple wall-box checks to start. Add **Rapier** (`@dimforge/rapier3d-compat`) only if needed | Keeps the bundle small |
| UI overlays | **Tailwind** + **Headless UI / Reka UI** | Info panels, mode switcher and menus sit on top of the canvas |
| State | **Pinia** | Current mode, active exhibit, audio on/off, loading progress |
| Content | **@nuxt/content** (YAML/Markdown files) | Your resume data lives in files. The scenes read from them, so updating your CV means editing data, not 3D code |
| 3D assets | **Blender** → glTF/GLB, compressed with **gltf-transform** (Draco + KTX2) | Baked lighting in Blender looks great and is cheap to render |
| Audio (optional) | **Howler.js** | Ambient gallery music, coaster wind and click sounds, muted by default |
| Hosting | **Vercel** or **Netlify** | Free tier, good CDN for GLB files |

### Suggestions to make it look better
- **Bake lighting in Blender** for the gallery (soft shadows, ambient occlusion) instead of using real-time lights. This gives you the look of a high-end site at low cost.
- **HDRI environment map** (from Poly Haven, free) for realistic reflections on frames and floors.
- **Bloom + vignette** post-processing, and a little **fog** in coaster mode for depth.
- **One consistent art direction**: either clean minimalist (white walls, warm wood, gallery spotlights) or stylized low-poly with a strong color palette. Don't mix them.
- **Custom font** on 3D text (troika text through cientos `<Text3D>`/`<Text>`) that matches the UI font (for example Inter or Space Grotesk, plus a serif for the gallery wall labels).
- **Animated loading screen** with a progress bar driven by `useProgress`. First impressions matter.
- **Micro-interactions**: frames light up when you get close, the cursor changes on hover, and a camera "dolly in" when you open an exhibit.

---

## Site structure

```
pages/
  index.vue          # Landing: name, tagline, buttons → Gallery / Dive / Coaster / Quick Resume
  dive.vue           # Mode 3: scuba dive
  gallery.vue        # Mode 1
  coaster.vue        # Mode 2
  resume.vue         # Plain 2D fallback (recruiters, SEO, mobile on weak devices)
components/
  ui/                # Tailwind overlays: ModeSwitcher, InfoPanel, LoadingScreen, Controls hint, AudioToggle
  gallery/           # GalleryScene, Room, Exhibit (frame + spotlight + trigger), PlayerController
  coaster/           # CoasterScene, Track, Cart, Station (timeline stop), Billboard
  shared/            # Environment, PostFX, Lighting
composables/
  usePlayerMovement.ts   # WASD/joystick + collision
  useProximity.ts        # detects when the player is near an exhibit
  useTrackRide.ts        # moves the cart along the curve, handles stop/resume at stations
content/
  experience.yml  education.yml  projects.yml  timeline.yml  future.yml
public/models/  public/textures/  public/images/projects/
stores/ app.ts
```

Note: always keep a **"Quick Resume"** 2D page. Recruiters often have 30 seconds, and search engines can't read WebGL content. It also works as the fallback for old phones and for visitors who set `prefers-reduced-motion`.

---

## Mode 1: Art Gallery (Professional)

**Layout:** a lobby with three wings: *Experience* (one framed exhibit per company), *Education*, and *Projects* (screenshots/video as framed paintings, plus a pedestal for tech stack icons).

**Controls**
- Desktop: WASD/arrow keys + mouse look (cientos `PointerLockControls`). Clicking the floor teleports you there.
- Mobile: virtual joystick (nipplejs) + drag to look. Tapping an exhibit auto-walks you to it.
- "Guided tour" button: the camera visits each exhibit in order on a GSAP path, for people who don't want to walk.

**Exhibit behavior**
- Each frame has a spotlight and a wall plaque (title + dates).
- `useProximity` triggers when you are within about 2m. The frame glows and a "Press E / Tap to view" hint appears.
- Opening it dollies the camera in and slides in a Tailwind `InfoPanel` (role, achievements, stack chips, links to GitHub/live demo).
- Projects can show a looping `<video>` texture on the canvas.

**Build approach:** model the room shell in Blender (walls, floor, benches) with baked lighting → one GLB. Place exhibits in code from `content/*.yml` at predefined wall "slots". Adding a project then means adding a YAML entry, not doing 3D work.

---

## Mode 2: Roller Coaster (Fun / Timeline)

**Track:** a `CatmullRomCurve3` through hand-placed control points. Rails come from `TubeGeometry` (or an extruded rail profile). Supports are instanced cylinders placed every N meters.

**Ride logic (`useTrackRide`)**
- A progress value `t` (0→1) moves the cart with `curve.getPointAt(t)`. Orientation comes from `getTangentAt` and Frenet frames, so the cart banks into turns.
- Camera choices: first-person seat view (default) and third-person chase view.
- Speed comes from simple fake physics: it slows on climbs and speeds up on drops, using the tangent's y value.
- **Stations** = timeline entries at fixed `t` values. The cart eases to a stop and a large billboard/scene appears (university campus → company 1 → company 2 → current job). A UI card shows details. "Continue" resumes the ride.
- Visitors can also scroll to scrub through the ride, or use a timeline scrubber at the bottom to jump to any station.

**Themed segments** (this is where it gets memorable)
- Studies: calm, slow incline through a "campus" with books/graduation cap props.
- Each company: color theme + logo billboard + small props tied to what you did there.
- Current job: brightest section, a big loop.
- **Future plans**: the track goes up into the sky/space with an unfinished track ending in scaffolding and floating "next goals" signs, ending with a "Let's work together" contact station.

---

## Mode 3: Scuba Dive (Fun / Story mode, based on your hobby)

A first-person scuba dive. Visitors swim through a reef while a **sea turtle guide** tells your story, and objects on the reef reveal more details when clicked.

**Atmosphere (most of the visual impact comes from this)**
- Blue-green exponential **fog** that gets darker with depth, plus a **god rays** effect from the surface (`@tresjs/post-processing` GodRays/bloom).
- **Caustics** shader projected on the sand and rocks (moving light patterns), a small custom GLSL material.
- Particles: rising **bubbles** from the diver's regulator and floating "marine snow". Use instanced points.
- **Kelp/seagrass** swaying through a vertex shader, and **fish schools** using simple boids on `InstancedMesh`.
- **Diver mask overlay**: a Tailwind/CSS vignette frame + HUD showing a **depth gauge** (used as the timeline: deeper = later in your career) and an **air gauge** (journey progress).
- Audio (optional, muted by default): breathing through a regulator, bubbles, muffled ambient ocean.

**Controls**
- Desktop: WASD to swim, Space/Shift to rise/sink, mouse look. Movement has inertia and gentle drift so it feels like floating, plus slight camera bob.
- Mobile: joystick + drag to look, or **"Follow the turtle"** auto-swim (on by default), so nobody gets lost.

**Story flow (zones = timeline)**
| Zone (depth) | Content | Interaction |
|---|---|---|
| Shallow lagoon (5m) | Intro: who you are | Turtle greets the visitor with a speech bubble |
| Sunken schoolhouse / shipwreck (10m) | Education | Click portholes → certificates/grades appear |
| Coral reef sections (15–25m), one per company | Work experience | Turtle explains each role. **Click rocks → coral grows out** (GSAP scale/morph animation) showing achievements and tech stack |
| Clam/oyster field | Projects | Click a clam → it opens and the "pearl" shows a project card (screenshot, links) |
| Current reef (30m) | Current job | Brightest, most colorful area |
| Deep trench with bioluminescence (40m+) | Future plans | Glowing jellyfish/plankton spell out goals |
| Treasure chest | Contact / CV download | Opens to a contact panel |

**Turtle guide:** an animated GLB turtle (CC0/CC-BY from Sketchfab/Poly Pizza, or modeled in Blender) moves along a `CatmullRomCurve3` path between zones. At each zone it waits and shows a speech bubble (cientos `<Html>` + Tailwind) with the zone text from `content/timeline.yml`. "Next" swims it to the next zone. This reuses the same path/station logic as the coaster (`useTrackRide`), so the two modes share code.

**Clickable objects:** TresJS pointer events (`@click`, `@pointer-enter`) on rocks/clams with hover glow and cursor change. Each clickable references a content entry by id, so all text stays in YAML.

**New files:** `pages/dive.vue`, `components/dive/` (DiveScene, Turtle, CoralRock, Clam, FishSchool, Bubbles, Kelp, CausticsMaterial, DiverHUD), `composables/useSwimControls.ts`.

> **Mode count:** the plan now has Gallery + Coaster + Dive. If three is too much to build, I'd recommend **Gallery + Dive**: it's more personal and memorable than a roller coaster, and recruiters will remember "the scuba diving developer". The coaster can be added later because it shares the path/station code.

---

## Shared concerns
- **Performance:** a single `<TresCanvas>` per page, `dpr` capped at 1.5–2, instanced meshes for repeated items, Draco/KTX2 compressed assets, lazy-load the 3D pages, and a target of under 5–8 MB total download.
- **Device detection:** low-end / mobile devices get lower post-FX and shadow quality. If WebGL fails, offer the Quick Resume.
- **Accessibility:** keyboard-only navigation, "skip 3D" link, audio muted by default, `prefers-reduced-motion` turns the coaster into a gentle glide with no camera roll.
- **SEO:** `useSeoMeta`, an Open Graph image, and the Quick Resume page server-rendered with all the text.

---

## Phased build order
1. **Setup**: Nuxt 4 + Tailwind + TresJS + Pinia + Content. Landing page and Quick Resume page built from the YAML content. *(This alone is a shippable portfolio.)*
2. **Gallery MVP**: box room, movement + collision, exhibits generated from content, InfoPanel.
3. **Dive MVP**: fog + swim controls, turtle on a path with speech bubbles, clickable rocks → coral info, clams → projects.
4. **Coaster MVP** (optional / later): curve track, cart ride, stations with cards, scrubber. Reuses the dive path logic.
5. **Art pass**: Blender gallery with baked lighting, HDRI, caustics/god rays/particles underwater, post-FX, fonts, loading screen.
6. **Polish**: mobile controls, guided tour, audio, performance tuning, accessibility, SEO, deploy.

## Verification
- `npm run dev` and walk both modes on desktop Chrome/Safari and a real phone.
- Check FPS with the `r3f-perf`-style TresJS devtools / Chrome Performance. Target 60fps desktop, 30+ fps mid-range mobile.
- Lighthouse on `/` and `/resume` (performance + SEO).
- `nuxt generate` → preview the static build → deploy to Vercel/Netlify preview.

## Decisions (2026-11-08)
- **Art direction: minimalist realistic.**
  - Gallery: white plaster walls, pale oak floor, warm gallery spotlights, thin black frames, serif plaques.
  - Dive: natural blues and teals, soft caustics. Realistic corals kept clean, with few colors per zone.
  - UI: Inter + a serif (e.g. Fraunces), neutral palette with one accent color.
- **Blender is in the pipeline:**
  - Model the gallery shell, the shipwreck, the rig legs and the rocks in Blender. Bake the lighting and ambient occlusion into textures.
  - Export to GLB, then run `gltf-transform optimize --compress draco --texture-compress ktx2`.
  - Source the turtle, fish and corals from CC0/CC-BY libraries (Poly Haven, Sketchfab), then clean them up and re-texture them in Blender to match the style.
  - Keep `.blend` source files in `/blender` (git LFS) and exported GLBs in `public/models`.
- **Content:** drafted in `content/*.yml` from the 2024 resume, plus AFED Digital / EDAFY, the QHSE lead role and the F&B + O&G geophysics projects. `TODO` marks what is still missing.
- **QHSE Spiritual & Mental Health lead** appears as the dive's **safety stop**: the ascent pause divers take for wellbeing.
- **Privacy:** no phone number or street address on the public site. Only the city, email and LinkedIn are shown.
