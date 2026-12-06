<script setup lang="ts">
import { TresCanvas } from '@tresjs/core'
import { useAppStore } from '~/stores/app'

useSeoMeta({ title: 'The Gallery — Fikri Aliff' })
const { data: r } = await useResume()
const built = computed(() => r.value ? buildGallery(r.value) : null)
const rooms = computed(() => built.value?.rooms ?? [])
const { index, near, auto } = useGalleryTour()
const store = useAppStore()

const count = computed(() => built.value?.exhibits.length ?? 0)
const current = computed(() => built.value?.exhibits[index.value])
const welcome = ref(true)
const activeRoom = computed(() => current.value?.room ?? -1)

/** Manual navigation: always takes over from the guided tour. */
function step(dir: number) {
  welcome.value = false
  auto.value = false
  const next = index.value < 0 ? (dir > 0 ? 0 : count.value - 1) : index.value + dir
  index.value = Math.min(count.value - 1, Math.max(0, next))
}
function goTo(i: number) {
  welcome.value = false; auto.value = false
  const ex = built.value?.exhibits[i]
  if (index.value === i && ex) store.open(ex.item) // already there: reopen its details
  else index.value = i
}
function startTour() {
  welcome.value = false
  auto.value = true
  if (index.value < 0 || index.value === count.value - 1) index.value = 0
}
function explore() { welcome.value = false; auto.value = false }

// ---------- Guided tour timer ----------
let timer: ReturnType<typeof setTimeout> | undefined
watch([index, auto], () => {
  clearTimeout(timer)
  if (!auto.value) return
  if (index.value >= count.value - 1) { timer = setTimeout(() => { auto.value = false }, 9000); return }
  timer = setTimeout(() => { if (auto.value) index.value++ }, 9000) // ~2s glide + ~7s to read
})
// Closing the panel yourself means you've taken over.
watch(() => store.panel, (p, old) => { if (!p && old) auto.value = false })

// ---------- Scroll, keys, swipe: one gesture = one work ----------
let wheelAcc = 0, lastStep = 0
const overUi = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('aside, nav, [data-ui], [data-lightbox]')
function onWheel(e: WheelEvent) {
  if (overUi(e.target)) return
  wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
  const now = performance.now()
  if (Math.abs(wheelAcc) > 40 && now - lastStep > 850) {
    step(Math.sign(wheelAcc)); wheelAcc = 0; lastStep = now
  }
  clearTimeout(wheelReset); wheelReset = setTimeout(() => { wheelAcc = 0 }, 200)
}
let wheelReset: ReturnType<typeof setTimeout> | undefined

function onKey(e: KeyboardEvent) {
  if (document.querySelector('[data-lightbox]')) return // arrows page through screenshots instead
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.code)) { e.preventDefault(); step(1) }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.code)) { e.preventDefault(); step(-1) }
  else if (e.code === 'Space') { e.preventDefault(); auto.value ? (auto.value = false) : startTour() }
  else if (e.code === 'KeyE' && near.value >= 0) goTo(near.value)
}

let touch: { x: number, y: number, t: number } | null = null
function onPointerDown(e: PointerEvent) {
  if (e.pointerType !== 'touch' || overUi(e.target)) return
  touch = { x: e.clientX, y: e.clientY, t: performance.now() }
}
function onPointerUp(e: PointerEvent) {
  if (!touch || e.pointerType !== 'touch') return
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y, dt = performance.now() - touch.t
  touch = null
  if (dt < 700 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
  else if (dt < 700 && dy < -60 && Math.abs(dy) > Math.abs(dx) * 1.4) step(1) // swipe up = next too
}

onMounted(() => {
  addEventListener('wheel', onWheel, { passive: true })
  addEventListener('keydown', onKey)
  addEventListener('pointerdown', onPointerDown)
  addEventListener('pointerup', onPointerUp)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  removeEventListener('wheel', onWheel)
  removeEventListener('keydown', onKey)
  removeEventListener('pointerdown', onPointerDown)
  removeEventListener('pointerup', onPointerUp)
  auto.value = false
  store.close()
})
</script>

<template>
  <div class="theme-light fixed inset-0 bg-[#e9e6df] text-ink" style="--panel-bottom: 8.5rem">
    <ModeSwitcher />
    <TresCanvas v-if="built" window-size :dpr="[1, 2]" :tone-mapping="4" :tone-mapping-exposure="1.05">
      <TresPerspectiveCamera :fov="62" :near="0.05" :far="120" />
      <GalleryScene :exhibits="built.exhibits" :rooms="built.rooms" />
    </TresCanvas>

    <!-- Welcome -->
    <Transition name="panel">
      <div v-if="welcome && built" data-ui class="fixed inset-x-3 top-1/2 z-40 mx-auto max-w-md -translate-y-1/2 rounded-2xl border border-line bg-paper/95 p-6 shadow-2xl backdrop-blur-xl">
        <p class="text-[11px] tracking-[0.2em] text-muted uppercase">{{ rooms.length }} rooms · {{ count }} works · about 2 minutes</p>
        <h1 class="mt-2 font-serif text-3xl">Welcome to the gallery</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">The rooms follow my story in order. Sit back and I’ll walk you through them one by one.</p>
        <ol class="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          <li v-for="(rm, i) in rooms" :key="rm.label"><span class="opacity-60">{{ rm.number }}</span> {{ rm.label }}<span v-if="i < rooms.length - 1" class="ml-3 opacity-40">→</span></li>
        </ol>
        <div class="mt-5 flex flex-wrap gap-2">
          <button class="rounded-full bg-ink px-5 py-2 text-sm text-paper hover:opacity-90" @click="startTour">▶ Start guided tour</button>
          <button class="rounded-full border border-line px-5 py-2 text-sm hover:bg-plaster" @click="explore">I’ll look around</button>
        </div>
        <p class="mt-4 text-xs text-muted">
          <span class="hidden sm:inline">Scroll or use ← → to move between works · click any frame</span>
          <span class="sm:hidden">Swipe to move between works · tap any frame</span>
        </p>
      </div>
    </Transition>

    <p
      v-if="near >= 0 && near !== index && !welcome"
      class="pointer-events-none fixed top-1/2 left-1/2 mt-10 hidden -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1 text-xs text-paper sm:block"
    >Press E to view</p>

    <!-- Navigation dock -->
    <div data-ui class="fixed inset-x-3 bottom-4 z-30 mx-auto flex max-w-xl flex-col items-center gap-2 sm:inset-x-auto sm:left-6 sm:w-[min(36rem,calc(100vw-460px))] sm:items-start">
      <div class="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-paper/85 p-1 text-xs shadow-sm backdrop-blur [scrollbar-width:none]">
        <button
          v-for="(rm, i) in rooms" :key="rm.label"
          class="shrink-0 rounded-full px-3 py-1.5 transition"
          :class="activeRoom === i ? 'bg-ink text-paper' : 'text-muted hover:bg-plaster hover:text-ink'"
          @click="goTo(rm.first)"
        ><span class="mr-1 opacity-50">{{ rm.number }}</span>{{ rm.label }}</button>
      </div>

      <div class="flex w-full items-center gap-1 rounded-full border border-line bg-paper/90 p-1 text-sm shadow-sm backdrop-blur">
        <button class="grid size-9 shrink-0 place-items-center rounded-full hover:bg-plaster disabled:opacity-30" :disabled="index <= 0" aria-label="Previous work" @click="step(-1)">←</button>
        <div class="min-w-0 flex-1 px-1 text-center">
          <div class="truncate text-xs">
            <template v-if="current"><span class="text-muted">{{ rooms[current.room]?.label }} · </span>{{ current.title }}</template>
            <template v-else>Guided tour</template>
          </div>
          <div class="mx-auto mt-1 h-0.5 w-full max-w-48 overflow-hidden rounded-full bg-line">
            <div class="h-full bg-ink transition-all duration-700" :style="{ width: `${((index + 1) / Math.max(1, count)) * 100}%` }" />
          </div>
        </div>
        <button class="grid size-9 shrink-0 place-items-center rounded-full hover:bg-plaster disabled:opacity-30" :disabled="index >= count - 1" aria-label="Next work" @click="step(1)">→</button>
        <button
          class="shrink-0 rounded-full px-3 py-2 text-xs transition"
          :class="auto ? 'bg-ink text-paper' : 'hover:bg-plaster'"
          :aria-label="auto ? 'Pause tour' : 'Play tour'"
          @click="auto ? (auto = false) : startTour()"
        >{{ auto ? '❚❚ Pause' : '▶ Tour' }}</button>
      </div>
    </div>

    <InfoPanel />
  </div>
</template>
