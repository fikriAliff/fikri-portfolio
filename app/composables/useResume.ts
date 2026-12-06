import type { Resume } from '~/types/resume'

/** Loads every file in /content once and exposes it as one typed object. */
export function useResume() {
  return useAsyncData('resume', async () => {
    const docs = await queryCollection('resume').all()
    const byStem = Object.fromEntries(docs.map(d => [d.stem, (d as any).meta ?? {}]))
    const items = (stem: string) => byStem[stem]?.items ?? []

    return {
      profile: byStem.profile,
      experience: items('experience'),
      education: items('education'),
      projects: items('projects'),
      skills: byStem.skills ?? {},
      future: items('future'),
    } as Resume
  })
}

/** Hides unfinished `TODO` values so placeholders never show on the live site. */
export const filled = (v?: string | null) => !!v && !v.trim().toUpperCase().startsWith('TODO')

export function formatRange(start?: string, end?: string) {
  const fmt = (v?: string) => {
    if (!filled(v)) return '…'
    if (v === 'present') return 'Present'
    const [y, m] = String(v).split('-')
    return m ? new Date(+y!, +m - 1).toLocaleString('en', { month: 'short', year: 'numeric' }) : y
  }
  return `${fmt(start)} – ${fmt(end)}`
}
