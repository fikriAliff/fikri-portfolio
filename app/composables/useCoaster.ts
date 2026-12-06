import type { PanelItem, Resume } from '~/types/resume'

export interface CoasterStop { item: PanelItem, label: string, year: string, kind: 'education' | 'job' | 'future' }

/** Timeline order: studies → each job by start date → the future. */
export function buildCoasterStops(r: Resume): CoasterStop[] {
  const key = (s: string) => (filled(s) ? s : '9999')
  const year = (s?: string) => (filled(s) && s !== 'present' ? String(s).slice(0, 4) : 'Now')
  return [
    ...r.education.map(e => ({ item: { kind: 'education', data: e } as PanelItem, label: e.institution, year: year(e.start), kind: 'education' as const })),
    ...[...r.experience].sort((a, b) => key(a.start).localeCompare(key(b.start)))
      .map(e => ({ item: { kind: 'experience', data: e } as PanelItem, label: e.company.split(' ')[0]!, year: year(e.start), kind: 'job' as const })),
    { item: { kind: 'future', data: r.future }, label: 'Next', year: '→', kind: 'future' },
  ]
}

/** Shared ride state between the scene and the HTML overlay. */
const target = ref(0)       // station the cart is heading to (or stopped at)
const riding = ref(false)
const boarded = ref(false)  // false until the visitor presses "Start the ride"
const speedKmh = ref(0)
const view = ref<'seat' | 'chase'>('seat')
export function useCoaster() {
  return { target, riding, boarded, speedKmh, view }
}
