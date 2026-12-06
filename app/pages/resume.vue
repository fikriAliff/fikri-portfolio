<script setup lang="ts">
const { data: r } = await useResume()
useSeoMeta({ title: 'Resume — Fikri Aliff', description: () => r.value?.profile.summary })

const skillLabel = (k: string) => k.charAt(0).toUpperCase() + k.slice(1)
</script>

<template>
  <div v-if="r">
    <ModeSwitcher theme-toggle />
    <main class="mx-auto max-w-3xl px-4 pt-24 pb-20 sm:px-8">
      <header>
        <h1 class="font-serif text-4xl font-light sm:text-5xl">{{ r.profile.name }}</h1>
        <p class="mt-2 text-muted">{{ r.profile.title }} · {{ r.profile.location }}</p>
        <p class="mt-5 leading-relaxed">{{ r.profile.summary }}</p>
        <div class="mt-5 flex flex-wrap items-center gap-5">
          <ContactLinks :contact="r.profile.contact" />
          <a v-if="r.profile.contact.cv_pdf" :href="r.profile.contact.cv_pdf" class="rounded-full bg-ink px-4 py-1.5 text-sm text-paper">Download CV</a>
        </div>
      </header>

      <section class="mt-14">
        <h2 class="border-b border-line pb-2 text-xs tracking-[0.25em] text-muted uppercase">Experience</h2>
        <article v-for="e in r.experience" :key="e.id" class="grid gap-1 border-b border-line py-6 sm:grid-cols-[160px_1fr] sm:gap-6">
          <p class="text-sm text-muted">{{ formatRange(e.start, e.end) }}<span v-if="e.type"> · {{ e.type }}</span></p>
          <div>
            <h3 class="font-serif text-xl">{{ e.company }}</h3>
            <p v-for="role in e.roles" :key="role.title" class="text-sm text-muted">{{ role.title }}</p>
            <ul class="mt-3 list-disc space-y-1 pl-4 text-sm leading-relaxed marker:text-line">
              <li v-for="h in e.highlights.filter(filled)" :key="h">{{ h }}</li>
              <li v-for="l in (e.leadership ?? []).filter(filled)" :key="l">{{ l.split(' - ')[0] }}</li>
            </ul>
            <StackChips :stack="e.stack" />
          </div>
        </article>
      </section>

      <section class="mt-14">
        <h2 class="border-b border-line pb-2 text-xs tracking-[0.25em] text-muted uppercase">Projects</h2>
        <article v-for="p in r.projects" :key="p.id" class="border-b border-line py-6">
          <h3 class="font-serif text-xl">{{ p.name }}</h3>
          <p class="mt-1 text-sm leading-relaxed">{{ p.summary }}</p>
          <StackChips :stack="p.stack" />
        </article>
      </section>

      <section class="mt-14">
        <h2 class="border-b border-line pb-2 text-xs tracking-[0.25em] text-muted uppercase">Education</h2>
        <article v-for="ed in r.education" :key="ed.id" class="grid gap-1 py-6 sm:grid-cols-[160px_1fr] sm:gap-6">
          <p class="text-sm text-muted">{{ formatRange(ed.start, ed.end) }}</p>
          <div>
            <h3 class="font-serif text-xl">{{ ed.institution }}</h3>
            <p class="text-sm">{{ ed.qualification }}</p>
            <p class="text-sm text-muted">CGPA {{ ed.cgpa }}<span v-for="a in ed.awards" :key="a"> · {{ a }}</span></p>
          </div>
        </article>
      </section>

      <section class="mt-14">
        <h2 class="border-b border-line pb-2 text-xs tracking-[0.25em] text-muted uppercase">Skills</h2>
        <dl class="mt-4 space-y-3 text-sm">
          <div v-for="(list, k) in r.skills" :key="k" class="grid sm:grid-cols-[160px_1fr] sm:gap-6">
            <dt class="text-muted">{{ skillLabel(String(k)) }}</dt>
            <dd>{{ list.filter(filled).join(' · ') }}</dd>
          </div>
          <div class="grid sm:grid-cols-[160px_1fr] sm:gap-6">
            <dt class="text-muted">Spoken</dt>
            <dd>{{ r.profile.languages.join(' · ') }}</dd>
          </div>
        </dl>
      </section>
    </main>
  </div>
</template>
