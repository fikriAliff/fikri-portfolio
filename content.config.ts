import { defineContentConfig, defineCollection, z } from '@nuxt/content'

// Every YAML file in /content is one "resume" document (profile, experience, projects...).
// Schemas stay loose while the TODOs are being filled in.
export default defineContentConfig({
  collections: {
    resume: defineCollection({
      type: 'data',
      source: '*.yml',
      schema: z.object({ body: z.any() }).passthrough(),
    }),
  },
})
