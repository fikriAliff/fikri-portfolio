<script setup lang="ts">
const { data: r } = await useResume()
const { dark, toggle } = useTheme()

const modes = [
  { to: '/gallery', kicker: 'Professional', title: 'The Gallery', body: 'Walk an exhibition of my experience, education and projects.', tone: 'paper' },
  { to: '/coaster', kicker: 'Thrill', title: 'The Coaster', body: 'Ride my timeline, from studies to today, then up into what’s next.', tone: 'dusk' },
  { to: '/resume', kicker: 'In a hurry', title: 'Quick Resume', body: 'Everything on one page. No 3D, 30 seconds.', tone: 'plain' },
]
</script>

<template>
  <main v-if="r" class="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-10 sm:px-8">
    <header class="flex items-center justify-between text-sm">
      <span class="font-serif text-lg italic">FA</span>
      <div class="flex items-center gap-3 text-muted">
        <span>{{ r.profile.location }}</span>
        <button
          class="grid size-9 place-items-center rounded-full border border-line text-ink transition hover:bg-plaster"
          :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'" @click="toggle"
        >
          <svg v-if="dark" viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          <svg v-else viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
        </button>
      </div>
    </header>

    <section class="mt-[10vh] max-w-3xl">
      <p class="text-xs tracking-[0.3em] text-muted uppercase">{{ r.profile.title }} · {{ r.profile.years_experience }} years</p>
      <h1 class="mt-4 font-serif text-5xl leading-[1.05] font-light tracking-tight sm:text-7xl">
        {{ r.profile.name }}
      </h1>
      <p class="mt-6 max-w-xl text-lg leading-relaxed text-muted">
        {{ filled(r.profile.tagline) ? r.profile.tagline : r.profile.summary }}
      </p>
    </section>

    <section class="mt-14 grid gap-4 pb-10 sm:grid-cols-3">
      <NuxtLink
        v-for="m in modes" :key="m.to" :to="m.to"
        class="group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-2xl border p-6 transition duration-500 hover:-translate-y-1 hover:shadow-xl"
        :class="{
          'border-line bg-plaster': m.tone === 'paper',
          'border-[#3a2c3f] bg-gradient-to-b from-[#e9a46a] via-[#8c5a7a] to-[#1d1b33] text-white': m.tone === 'dusk',
          'border-line bg-transparent': m.tone === 'plain',
        }"
      >
        <span class="text-xs tracking-[0.2em] uppercase opacity-60">{{ m.kicker }}</span>
        <div>
          <h2 class="font-serif text-3xl">{{ m.title }}</h2>
          <p class="mt-2 text-sm leading-relaxed opacity-75">{{ m.body }}</p>
          <span class="mt-4 inline-block text-sm transition group-hover:translate-x-1">Enter →</span>
        </div>
      </NuxtLink>
    </section>

    <footer class="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
      <ContactLinks :contact="r.profile.contact" />
      <span>© {{ new Date().getFullYear() }} {{ r.profile.name }}</span>
    </footer>
  </main>
</template>
