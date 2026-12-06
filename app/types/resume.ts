export interface Role { title: string, start?: string, end?: string }

export interface Experience {
  id: string
  company: string
  location?: string
  start: string
  end: string
  current?: boolean
  type?: string
  roles: Role[]
  highlights: string[]
  leadership?: string[]
  stack?: string[]
}

export interface Education {
  id: string
  institution: string
  qualification: string
  start: string
  end: string
  cgpa?: number
  awards?: string[]
}

export interface Project {
  id: string
  name: string
  company?: string
  /** e.g. "Final year project · Multimedia University" */
  context?: string
  /** Gallery room: 'education' or 'projects' (default) */
  room?: 'education' | 'projects'
  summary: string
  modules?: string[]
  role?: string
  stack?: string[]
  impact?: string
  images?: string[]
  /** Shown under the screenshots, e.g. "UI recreated for this portfolio" */
  images_note?: string
  link?: string | null
}

export interface Profile {
  name: string
  title: string
  tagline: string
  location: string
  years_experience: number
  summary: string
  languages: string[]
  contact: { email: string, linkedin: string, github?: string, cv_pdf?: string }
  hobbies?: { scuba?: { certification?: string, favourite_sites?: string[], favourite_creature?: string } }
}

export type Skills = Record<string, string[]>

export interface Resume {
  profile: Profile
  experience: Experience[]
  education: Education[]
  projects: Project[]
  skills: Skills
  future: string[]
}

/** Anything a gallery artwork or coaster station can open in the side panel. */
export type PanelItem =
  | { kind: 'experience', data: Experience }
  | { kind: 'education', data: Education }
  | { kind: 'project', data: Project }
  | { kind: 'profile', data: Profile }
  | { kind: 'skills', data: Skills }
  | { kind: 'future', data: string[] }
  | { kind: 'leadership', data: Experience }
