<script setup lang="ts">
/** `dark` = overlay style for the 3D scenes (glass over the coaster sky). */
const props = defineProps<{ dark?: boolean, themeToggle?: boolean }>()
const { dark: isDark, toggle } = useTheme()
const links = [
  { to: '/gallery', label: 'Gallery' },
  { to: '/coaster', label: 'Coaster' },
  { to: '/resume', label: 'Resume' },
]
</script>

<template>
  <nav
    class="fixed top-4 left-1/2 z-30 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-full border p-1 text-sm backdrop-blur-md"
    :class="props.dark ? 'border-white/15 bg-black/25 text-white' : 'border-line bg-paper/80 text-ink'"
    aria-label="Modes"
  >
    <NuxtLink to="/" class="px-2.5 py-1.5 font-serif italic sm:px-3">FA</NuxtLink>
    <NuxtLink
      v-for="l in links" :key="l.to" :to="l.to"
      class="rounded-full px-2.5 py-1.5 transition sm:px-3"
      :class="props.dark ? 'hover:bg-white/10' : 'hover:bg-plaster'"
      :active-class="props.dark ? 'bg-white/15' : 'bg-ink text-paper hover:bg-ink'"
    >{{ l.label }}</NuxtLink>
    <button
      v-if="themeToggle"
      class="grid size-8 place-items-center rounded-full transition hover:bg-plaster"
      :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
      @click="toggle"
    >
      <svg v-if="isDark" viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      <svg v-else viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
    </button>
  </nav>
</template>
