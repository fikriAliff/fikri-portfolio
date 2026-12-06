<script setup lang="ts">
import { TresCanvas } from '@tresjs/core'
import { useAppStore } from '~/stores/app'

useSeoMeta({ title: 'The Coaster — Fikri Aliff' })
const { data: r } = await useResume()
const { target, riding, boarded, speedKmh, view } = useCoaster()
const store = useAppStore()
onBeforeUnmount(() => store.close())

const stops = computed(() => r.value ? buildCoasterStops(r.value) : [])
const goals = computed(() => (r.value?.future ?? []).filter(filled))
const n = computed(() => stops.value.length)
const atEnd = computed(() => boarded.value && !riding.value && target.value === n.value - 1)

const next = () => { if (target.value < n.value - 1) target.value++ }
const jump = (i: number) => { if (!boarded.value) boarded.value = true; target.value = i }

const onKey = (e: KeyboardEvent) => {
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault()
    if (!boarded.value) boarded.value = true
    else if (!riding.value) next()
  }
  if (e.code === 'KeyV') view.value = view.value === 'seat' ? 'chase' : 'seat'
}
onMounted(() => addEventListener('keydown', onKey))
onBeforeUnmount(() => removeEventListener('keydown', onKey))
</script>

<template>
  <div class="fixed inset-0 bg-[#cfe2ea] text-white">
    <ModeSwitcher dark />

    <TresCanvas v-if="r && stops.length" window-size :dpr="[1, 1.75]" :tone-mapping="4">
      <TresPerspectiveCamera :fov="72" :near="0.05" :far="1500" />
      <CoasterScene :stops="stops" :goals="goals" />
    </TresCanvas>

    <!-- Speed + camera -->
    <div class="fixed top-20 left-4 z-20 space-y-2 font-mono text-xs sm:top-6">
      <div class="pointer-events-none rounded-xl border border-white/15 bg-black/30 px-3 py-2 backdrop-blur">
        <div class="opacity-60">SPEED</div>
        <div class="text-2xl tabular-nums">{{ speedKmh }}<span class="text-sm opacity-60"> km/h</span></div>
      </div>
      <button
        class="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-left backdrop-blur transition hover:bg-black/45"
        @click="view = view === 'seat' ? 'chase' : 'seat'"
      >
        <div class="opacity-60">CAMERA</div>
        <div>{{ view === 'seat' ? 'Front seat' : 'Chase' }} ⇄</div>
      </button>
    </div>

    <!-- Boarding -->
    <Transition name="panel">
      <div v-if="!boarded" class="fixed inset-x-3 bottom-28 z-30 mx-auto max-w-md rounded-2xl border border-white/10 bg-[#1b1a2c]/85 p-6 shadow-2xl backdrop-blur-xl">
        <p class="text-[11px] tracking-[0.2em] uppercase opacity-50">{{ n }} stations · studies → today → next</p>
        <h1 class="mt-2 font-serif text-3xl">Ride the timeline</h1>
        <p class="mt-2 text-sm leading-relaxed opacity-80">The cart stops at each chapter of {{ r?.profile.name.split(' ')[0] }}’s career. The sky changes from morning to night as you go, and the last climb leads into the future.</p>
        <button class="mt-5 rounded-full bg-dusk px-5 py-2 text-sm font-medium text-[#1b1a2c] hover:bg-white" @click="boarded = true">Start the ride ↑</button>
        <p class="mt-3 hidden text-[11px] opacity-50 sm:block">Drag to look around · V switches camera · Enter for next stop</p>
      </div>
    </Transition>

    <!-- Continue -->
    <button
      v-if="boarded && !riding && !atEnd"
      class="fixed bottom-28 left-1/2 z-30 -translate-x-1/2 rounded-full bg-dusk px-5 py-2.5 text-sm font-medium text-[#1b1a2c] shadow-xl hover:bg-white sm:left-6 sm:translate-x-0"
      @click="next"
    >Next stop: {{ stops[target + 1]?.label }} →</button>

    <!-- End of the line -->
    <Transition name="panel">
      <div v-if="atEnd && !store.panel" class="fixed inset-x-3 bottom-28 z-30 mx-auto max-w-md rounded-2xl border border-white/10 bg-[#141729]/85 p-6 shadow-2xl backdrop-blur-xl">
        <p class="text-[11px] tracking-[0.2em] uppercase opacity-50">End of the built track</p>
        <h2 class="mt-2 font-serif text-3xl">Let’s build the next part together</h2>
        <ContactLinks v-if="r" :contact="r.profile.contact" class="mt-4" />
        <div class="mt-5 flex gap-2">
          <button class="rounded-full border border-white/20 px-4 py-1.5 text-sm hover:bg-white/10" @click="jump(0)">Ride again</button>
          <NuxtLink to="/" class="rounded-full bg-dusk px-4 py-1.5 text-sm text-[#1b1a2c]">Exit ride</NuxtLink>
        </div>
      </div>
    </Transition>

    <!-- Timeline scrubber -->
    <nav class="fixed inset-x-3 bottom-4 z-30 mx-auto max-w-3xl rounded-2xl border border-white/10 bg-black/30 px-4 py-3 backdrop-blur-md" aria-label="Timeline">
      <ol class="relative flex items-start justify-between">
        <div class="absolute top-[7px] right-2 left-2 h-px bg-white/25" />
        <li v-for="(st, i) in stops" :key="i" class="relative z-10 flex min-w-0 flex-1 flex-col items-center">
          <button
            class="size-[15px] rounded-full border-2 transition"
            :class="i === target ? 'scale-125 border-dusk bg-dusk' : i < target ? 'border-white bg-white' : 'border-white/60 bg-black/40 hover:border-white'"
            :aria-label="`Go to ${st.label}`"
            @click="jump(i)"
          />
          <span class="mt-1.5 hidden truncate text-[10px] opacity-70 sm:block">{{ st.year }}</span>
          <span class="hidden max-w-full truncate px-0.5 text-[10px] opacity-90 md:block">{{ st.label }}</span>
        </li>
      </ol>
    </nav>

    <InfoPanel dark />
  </div>
</template>
