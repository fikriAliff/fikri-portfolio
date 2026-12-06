// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxt/content', '@pinia/nuxt', '@tresjs/nuxt', '@nuxt/fonts'],

  // Folders organise files only; components are used as <InfoPanel>, not <UiInfoPanel>.
  components: [{ path: '~/components', pathPrefix: false }],

  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  // Node 22.5+ ships SQLite, so @nuxt/content needs no native addon.
  content: { experimental: { sqliteConnector: 'native' } },

  // WebGL scenes only run in the browser; the resume page stays server-rendered for SEO.
  routeRules: {
    '/gallery': { ssr: false },
    '/coaster': { ssr: false },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Fikri Aliff — Product Engineer',
      meta: [
        { name: 'description', content: 'Interactive portfolio of Fikri Aliff, Product Engineer. Walk the gallery or ride the coaster through my career.' },
        { name: 'theme-color', content: '#f6f4ef' },
      ],
    },
  },
})
