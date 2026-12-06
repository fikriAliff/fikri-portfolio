import type { PanelItem, Project, Resume } from '~/types/resume'

/**
 * Gallery layout: a row of rooms you walk through in order, connected by doorways.
 *   01 Welcome → 02 Education → 03 Experience → 04 Projects → 05 What's next
 * Inside a room, works alternate left / right as you go deeper, so the tour reads like a story.
 * A work is a "bay": one print, plus up to 4 screenshots hung to its right.
 */

export type PrintOpts = Parameters<typeof makePrintTexture>[0]
export interface Frame { kind: 'print' | 'image', print?: PrintOpts, src?: string, w: number, h: number, dx: number, y: number }
export interface Exhibit {
  item: PanelItem
  title: string
  room: number
  side: 'left' | 'right'
  /** Centre of the bay along the room (world z). */
  z: number
  width: number
  frames: Frame[]
}
export interface Room { label: string, number: string, z0: number, z1: number, first: number }

export const GALLERY = { halfWidth: 5.5, height: 4.6, doorHalf: 1.3, doorH: 3.1, wall: 0.3, start: 2 }

// Muted, realistic pigment tones for the abstract prints.
const ACCENTS = ['#b8916a', '#7d9a8c', '#c08a7a', '#8a9bb3', '#c9b27c', '#9a8aa8', '#7f9fa0', '#b07d62']
let accentI = 0
const accent = () => ACCENTS[accentI++ % ACCENTS.length]!

const PRINT = { w: 1.5, h: 1.875, y: 1.75 }
const SHOT = { w: 1.6, h: 1.0, gap: 0.55 } // gap leaves room for each frame's mat + border

/** A print and (optionally) screenshots beside it, centred on the bay. */
function bay(item: PanelItem, title: string, print: PrintOpts, images: string[] = [], big = false): Omit<Exhibit, 'room' | 'side' | 'z'> {
  const pw = big ? 1.9 : PRINT.w, ph = big ? 2.375 : PRINT.h
  const frames: Frame[] = [{ kind: 'print', print: { accent: accent(), ...print }, w: pw, h: ph, dx: 0, y: PRINT.y + (big ? 0.1 : 0) }]
  const shots = images.slice(0, 4)
  const rows = shots.length > 1 ? 2 : 1
  const cols = Math.ceil(shots.length / rows)
  shots.forEach((src, k) => {
    const col = Math.floor(k / rows), row = k % rows
    frames.push({
      kind: 'image', src, w: SHOT.w, h: SHOT.h,
      dx: pw / 2 + 0.75 + SHOT.w / 2 + col * (SHOT.w + SHOT.gap),
      y: rows === 2 ? (row === 0 ? 2.47 : 1.03) : PRINT.y,
    })
  })
  const total = pw + (cols ? 0.75 + cols * SHOT.w + (cols - 1) * SHOT.gap : 0)
  const shift = total / 2 - pw / 2
  frames.forEach(f => { f.dx -= shift })
  return { item, title, width: total + 1.4, frames }
}

const projectBay = (p: Project) => bay(
  { kind: 'project', data: p }, p.name,
  { kicker: p.context ?? 'Project', title: p.name, subtitle: p.modules?.filter(filled).join(' · '), lines: [p.summary] },
  p.images ?? [],
)

export function buildGallery(r: Resume) {
  accentI = 0
  const startKey = (s: string) => (filled(s) ? s : '9999')
  const jobs = [...r.experience].sort((a, b) => startKey(a.start).localeCompare(startKey(b.start)))
  const lead = r.experience.find(e => e.leadership?.filter(filled).length || e.leadership?.length)
  const skillLines = Object.entries(r.skills).filter(([k]) => k !== 'soft')
    .map(([k, v]) => `${k[0]!.toUpperCase()}${k.slice(1)}: ${v.filter(filled).join(', ')}`)

  const roomDefs: { label: string, bays: ReturnType<typeof bay>[] }[] = [
    {
      label: 'Welcome',
      bays: [
        bay({ kind: 'profile', data: r.profile }, 'About me',
          { kicker: `${r.profile.title} · ${r.profile.location}`, title: r.profile.name, subtitle: `${r.profile.years_experience} years building products`, lines: [r.profile.summary], accent: '#0e5a63' }, [], true),
        bay({ kind: 'skills', data: r.skills }, 'Toolbox',
          { kicker: 'Toolbox', title: 'What I build with', lines: skillLines }),
      ],
    },
    {
      label: 'Education',
      bays: [
        ...r.education.map(e => bay({ kind: 'education', data: e }, e.institution,
          { kicker: formatRange(e.start, e.end), title: e.institution, subtitle: e.qualification, lines: [`CGPA ${e.cgpa}`, ...(e.awards ?? [])] })),
        ...r.projects.filter(p => p.room === 'education').map(projectBay),
      ],
    },
    {
      label: 'Experience',
      bays: jobs.map(e => bay({ kind: 'experience', data: e }, e.company,
        { kicker: formatRange(e.start, e.end), title: e.company, subtitle: e.roles.map(x => x.title).join(' → '), lines: e.highlights.filter(filled).slice(0, 3) })),
    },
    {
      label: 'Projects',
      bays: [
        ...r.projects.filter(p => p.room !== 'education').map(projectBay),
        ...(lead ? [bay({ kind: 'leadership', data: lead }, 'Leadership',
          { kicker: 'Leadership', title: lead.leadership![0]!.split(' - ')[0]!.replace(/^Lead, /, ''), subtitle: 'Lead', lines: [lead.company] })] : []),
      ],
    },
    {
      label: 'What’s next',
      bays: [
        bay({ kind: 'future', data: r.future }, 'Where I’m heading',
          { kicker: 'Next', title: 'Where I’m heading', lines: r.future.filter(filled).length ? r.future.filter(filled) : ['More to come.'] }),
        bay({ kind: 'profile', data: r.profile }, 'Let’s work together',
          { kicker: 'Contact', title: 'Let’s work together', lines: [r.profile.contact.email, r.profile.contact.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')], accent: '#0e5a63' }),
      ],
    },
  ].filter(d => d.bays.length)

  const exhibits: Exhibit[] = []
  const rooms: Room[] = []
  let z0 = GALLERY.start
  const entry = 5, exit = 2.2 // works start deep enough to be in view as you walk in
  roomDefs.forEach((def, ri) => {
    // Alternate sides; each side stacks its bays front-to-back.
    const cursor = { left: z0 - entry, right: z0 - entry }
    const placed = def.bays.map((b, i) => {
      const side = i % 2 === 0 ? 'left' as const : 'right' as const
      const z = cursor[side] - b.width / 2
      cursor[side] -= b.width + 0.4
      return { ...b, side, z, room: ri }
    })
    const z1 = Math.min(cursor.left, cursor.right, z0 - 9) - exit
    rooms.push({ label: def.label, number: String(ri + 1).padStart(2, '0'), z0, z1, first: exhibits.length })
    exhibits.push(...placed)
    z0 = z1 - GALLERY.wall
  })
  return { exhibits, rooms }
}

/** Shared between the 3D scene and the HTML overlay. */
const index = ref(-1)
const near = ref(-1)
/** Guided tour: glides to the next work on its own until the visitor takes over. */
const auto = ref(false)
export function useGalleryTour() {
  return { index, near, auto }
}
