<script setup lang="ts">
import { useAppStore } from '~/stores/app'

defineProps<{ dark?: boolean }>()
const store = useAppStore()
const item = computed(() => store.panel)

/** Enlarged screenshot; Escape closes it first, then the panel. */
const zoom = ref<{ list: string[], i: number } | null>(null)
watch(item, () => { zoom.value = null })
onKeyStroke('Escape', () => { if (zoom.value) zoom.value = null; else store.close() })
onKeyStroke('ArrowRight', () => { if (zoom.value) zoom.value.i = (zoom.value.i + 1) % zoom.value.list.length })
onKeyStroke('ArrowLeft', () => { if (zoom.value) zoom.value.i = (zoom.value.i - 1 + zoom.value.list.length) % zoom.value.list.length })
function onKeyStroke(key: string, fn: () => void) {
  const h = (e: KeyboardEvent) => e.key === key && fn()
  onMounted(() => window.addEventListener('keydown', h))
  onBeforeUnmount(() => window.removeEventListener('keydown', h))
}
</script>

<template>
  <Transition name="panel">
    <aside
      v-if="item"
      class="fixed inset-x-3 bottom-[var(--panel-bottom,0.75rem)] z-40 max-h-[62vh] overflow-y-auto rounded-2xl border p-6 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-4 sm:max-h-none sm:w-[400px]"
      :class="dark ? 'border-white/10 bg-[#16161d]/85 text-white' : 'border-line bg-paper/95 text-ink'"
      role="dialog" aria-modal="false"
    >
      <button
        class="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-lg opacity-60 transition hover:opacity-100"
        aria-label="Close" @click="store.close()"
      >×</button>

      <!-- Experience / leadership -->
      <template v-if="item.kind === 'experience' || item.kind === 'leadership'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">
          {{ item.kind === 'leadership' ? 'Leadership' : formatRange(item.data.start, item.data.end) }}
        </p>
        <h2 class="mt-2 pr-8 font-serif text-2xl leading-tight">{{ item.data.company }}</h2>
        <template v-if="item.kind === 'experience'">
          <p v-for="r in item.data.roles" :key="r.title" class="mt-1 text-sm opacity-80">{{ r.title }}</p>
          <ul class="mt-5 space-y-2 text-sm leading-relaxed">
            <li v-for="h in item.data.highlights.filter(filled)" :key="h" class="flex gap-2">
              <span class="mt-2 size-1 shrink-0 rounded-full bg-current opacity-50" />{{ h }}
            </li>
          </ul>
          <ul v-if="item.data.leadership?.filter(filled).length" class="mt-4 space-y-1 text-sm">
            <li v-for="l in item.data.leadership" :key="l" class="opacity-80">★ {{ l.split(' - ')[0] }}</li>
          </ul>
          <StackChips :stack="item.data.stack" :dark="dark" />
        </template>
        <template v-else>
          <p v-for="l in item.data.leadership" :key="l" class="mt-4 text-sm leading-relaxed">{{ l.split(' - ')[0] }}</p>
          <p class="mt-3 text-sm opacity-70">Looking after people is part of building good products.</p>
        </template>
      </template>

      <template v-else-if="item.kind === 'education'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">{{ formatRange(item.data.start, item.data.end) }}</p>
        <h2 class="mt-2 pr-8 font-serif text-2xl">{{ item.data.institution }}</h2>
        <p class="mt-1 text-sm opacity-80">{{ item.data.qualification }}</p>
        <div class="mt-5 flex gap-6 text-sm">
          <div v-if="item.data.cgpa"><div class="font-serif text-3xl">{{ item.data.cgpa }}</div><div class="opacity-60">CGPA</div></div>
          <div v-for="a in item.data.awards" :key="a"><div class="font-serif text-3xl">🏅</div><div class="opacity-60">{{ a }}</div></div>
        </div>
      </template>

      <template v-else-if="item.kind === 'project'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">{{ item.data.context ?? 'Project' }}</p>
        <h2 class="mt-2 pr-8 font-serif text-2xl">{{ item.data.name }}</h2>
        <p v-if="filled(item.data.role)" class="mt-1 text-sm opacity-80">{{ item.data.role }}</p>
        <p class="mt-3 text-sm leading-relaxed opacity-90">{{ item.data.summary }}</p>
        <div v-if="item.data.images?.length" class="mt-4">
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="(src, k) in item.data.images" :key="src"
              class="group overflow-hidden rounded-lg border border-current/10 bg-black/5"
              :aria-label="`Enlarge screenshot ${k + 1}`"
              @click="zoom = { list: item.data.images!, i: k }"
            >
              <img :src="src" alt="" loading="lazy" class="aspect-[16/10] w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]">
            </button>
          </div>
          <p v-if="item.data.images_note" class="mt-2 text-[11px] opacity-50">{{ item.data.images_note }}</p>
        </div>
        <div v-if="item.data.modules?.filter(filled).length" class="mt-4 flex flex-wrap gap-2 text-xs">
          <span v-for="m in item.data.modules.filter(filled)" :key="m" class="rounded-md border border-current/20 px-2 py-1">{{ m }}</span>
        </div>
        <p v-if="filled(item.data.impact)" class="mt-4 text-sm">{{ item.data.impact }}</p>
        <StackChips :stack="item.data.stack" :dark="dark" />
        <a v-if="item.data.link" :href="item.data.link" target="_blank" class="mt-5 inline-block text-sm underline underline-offset-4">View project ↗</a>
      </template>

      <template v-else-if="item.kind === 'profile'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">{{ item.data.location }}</p>
        <h2 class="mt-2 pr-8 font-serif text-2xl">{{ item.data.name }}</h2>
        <p class="mt-1 text-sm opacity-80">{{ item.data.title }} · {{ item.data.years_experience }} years</p>
        <p class="mt-4 text-sm leading-relaxed">{{ item.data.summary }}</p>
        <ContactLinks :contact="item.data.contact" class="mt-5" />
      </template>

      <template v-else-if="item.kind === 'skills'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">Toolbox</p>
        <h2 class="mt-2 font-serif text-2xl">What I build with</h2>
        <dl class="mt-4 space-y-3 text-sm">
          <div v-for="(list, k) in item.data" :key="k">
            <dt class="text-xs tracking-wide uppercase opacity-50">{{ k }}</dt>
            <dd class="mt-1 flex flex-wrap gap-1.5">
              <span v-for="sk in list.filter(filled)" :key="sk" class="rounded-full px-2.5 py-1 text-xs" :class="dark ? 'bg-white/10' : 'bg-plaster'">{{ sk }}</span>
            </dd>
          </div>
        </dl>
      </template>

      <template v-else-if="item.kind === 'future'">
        <p class="text-xs tracking-[0.2em] uppercase opacity-60">Next</p>
        <h2 class="mt-2 font-serif text-2xl">Where I'm heading</h2>
        <ul v-if="item.data.filter(filled).length" class="mt-4 space-y-2 text-sm">
          <li v-for="g in item.data.filter(filled)" :key="g">→ {{ g }}</li>
        </ul>
        <p v-else class="mt-4 text-sm opacity-70">Goals coming soon.</p>
      </template>
    </aside>
  </Transition>

  <!-- Screenshot lightbox -->
  <Transition name="panel">
    <div v-if="zoom" data-lightbox class="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm" @click.self="zoom = null">
      <img :src="zoom.list[zoom.i]" alt="Project screenshot" class="max-h-[85vh] max-w-full rounded-lg shadow-2xl">
      <div class="fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/10 p-1 text-sm text-white backdrop-blur">
        <button class="rounded-full px-3 py-1.5 hover:bg-white/15" aria-label="Previous screenshot" @click="zoom.i = (zoom.i - 1 + zoom.list.length) % zoom.list.length">←</button>
        <span class="tabular-nums opacity-80">{{ zoom.i + 1 }} / {{ zoom.list.length }}</span>
        <button class="rounded-full px-3 py-1.5 hover:bg-white/15" aria-label="Next screenshot" @click="zoom.i = (zoom.i + 1) % zoom.list.length">→</button>
        <button class="rounded-full px-3 py-1.5 hover:bg-white/15" aria-label="Close" @click="zoom = null">×</button>
      </div>
    </div>
  </Transition>
</template>
