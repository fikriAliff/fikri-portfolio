<script setup lang="ts">
import * as THREE from 'three'
import { useLoop, useTres } from '@tresjs/core'
import { useAppStore } from '~/stores/app'
import type { CoasterStop } from '~/composables/useCoaster'

const props = defineProps<{ stops: CoasterStop[], goals: string[] }>()
const store = useAppStore()
const { target, riding, boarded, speedKmh, view } = useCoaster()
const { scene } = useTres()

const S = props.stops.length
// The vertical loop comes right before the current job (the last job station).
const track = buildTrack(S, S - 2)
const root = new THREE.Group()

// ---------- World ----------
const near = track.samples.filter((_, i) => i % 12 === 0)
const ground = buildGround((x, z) => near.every(s => (s.p.x - x) ** 2 + (s.p.z - z) ** 2 > 64))
root.add(ground.group, buildTrackMesh(track))
const stars = buildStars(); root.add(stars.points)
const hemi = new THREE.HemisphereLight('#ffffff', '#8a8a70', 1.1)
const sun = new THREE.DirectionalLight('#fff4e2', 2.4)
root.add(hemi, sun, sun.target)
const cart = buildCart(); root.add(cart.group)

const { clickables } = useScenePicking({ onDrag: (dx, dy) => { look.yaw -= dx * 0.004; look.pitch = THREE.MathUtils.clamp(look.pitch - dy * 0.003, -0.8, 0.8) } })

onMounted(async () => {
  await waitForFonts()
  props.stops.forEach((st, i) => {
    const s = track.at(track.stationS[i]!)
    const d = st.item
    const tex = d.kind === 'experience'
      ? makePrintTexture({ kicker: `${formatRange(d.data.start, d.data.end)}`, title: d.data.company, subtitle: d.data.roles.map(r => r.title).join(' → '), lines: d.data.highlights.filter(filled).slice(0, 3), accent: ['#b8916a', '#c08a7a', '#7d9a8c', '#8a9bb3', '#c9b27c', '#9a8aa8', '#7f9fa0'][i % 7] })
      : d.kind === 'education'
        ? makePrintTexture({ kicker: formatRange(d.data.start, d.data.end), title: d.data.institution, subtitle: d.data.qualification, lines: [`CGPA ${d.data.cgpa}`, ...(d.data.awards ?? [])], accent: '#8a9bb3' })
        : makePrintTexture({ kicker: 'Next stop', title: 'What’s next', subtitle: 'The track isn’t finished yet', lines: ['Goals float ahead in the night sky.'], accent: '#f0a868', bg: '#141729', ink: '#f1e9dc' })
    const station = buildStation(s, tex, i, st.kind)
    station.board.userData.onClick = () => store.open(st.item)
    clickables.push(station.board)
    root.add(station.group)
  })
  const goalTex = (props.goals.length ? props.goals : ['More to come']).map(makeSignTexture)
  root.add(buildFuture(track, goalTex))
})

// ---------- Ride ----------
let s = 0                 // arc distance along the track
let v = 0                 // speed m/s
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const look = { yaw: 0, pitch: 0 }
const smp = { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3(), right: new THREE.Vector3() }
const basis = new THREE.Matrix4(), qTarget = new THREE.Quaternion(), qCart = new THREE.Quaternion()
const camPos = new THREE.Vector3(), tmp = new THREE.Vector3()
let first = true

watch(target, (i, prev) => {
  const goal = track.stationS[i]!
  store.close()
  if (goal < s - 0.5) { s = goal; v = 0; riding.value = false; store.open(props.stops[i]!.item) } // going back: jump there
  else if (boarded.value) riding.value = true
})
watch(boarded, (b) => { if (b) riding.value = true })

onMounted(() => { scene.value.fog = new THREE.Fog('#cfe2ea', 60, 420); scene.value.background = new THREE.Color('#cfe2ea') })
onBeforeUnmount(() => { target.value = 0; riding.value = false; boarded.value = false; speedKmh.value = 0 })

const { onBeforeRender } = useLoop()
onBeforeRender(({ delta, elapsed, camera }) => {
  const cam = camera.value as THREE.PerspectiveCamera | undefined
  if (!cam) return
  const dt = Math.min(delta, 0.05)

  // Speed: gravity on slopes + a gentle booster, braking smoothly into the next station.
  if (riding.value) {
    track.at(s, smp)
    v += (-9.8 * smp.t.y * 0.75 + 2.2) * dt
    const vMax = reduced ? 8 : 24
    v = THREE.MathUtils.clamp(v, smp.t.y > 0.15 ? 6 : 4, vMax)
    const dist = track.stationS[target.value]! - s
    v = Math.min(v, Math.sqrt(2 * 5.5 * Math.max(0, dist)) + 0.4)
    s += v * dt
    if (dist <= 0.05 || s >= track.stationS[target.value]!) {
      s = track.stationS[target.value]!; v = 0; riding.value = false
      store.open(props.stops[target.value]!.item)
    }
  }
  speedKmh.value = Math.round(v * 3.6)

  track.at(s, smp)
  // Cart sits on the rails, rotated to the track frame (banking, upside-down in the loop).
  basis.makeBasis(smp.right, smp.up, tmp.copy(smp.t).negate())
  qCart.setFromRotationMatrix(basis)
  cart.group.position.copy(smp.p).addScaledVector(smp.up, 0.12).addScaledVector(smp.t, -0.4)
  cart.group.quaternion.copy(qCart)

  const sk = skyAt(s / track.length)
  ;(scene.value.background as THREE.Color).copy(sk.sky)
  ;(scene.value.fog as THREE.Fog).color.copy(sk.sky)
  sun.color.copy(sk.sun); sun.intensity = sk.sunI; hemi.intensity = sk.hemi
  sun.position.copy(smp.p).add(new THREE.Vector3(-60, 30 + 60 * (1 - sk.night), 40)); sun.target.position.copy(smp.p)
  stars.material.opacity = sk.night
  cart.headlight.intensity = sk.night * 30
  setBuildingNight(sk.night)

  // Camera
    if (riding.value) { look.yaw *= 1 - dt * 1.5; look.pitch *= 1 - dt * 1.5 }
  if (view.value === 'seat') {
    camPos.copy(smp.p).addScaledVector(smp.up, 1.45).addScaledVector(smp.t, 0.2)
    qTarget.copy(qCart)
  } else {
    camPos.copy(smp.p).addScaledVector(smp.up, 3.2).addScaledVector(smp.t, -8)
    cam.up.copy(smp.up)
    const m = new THREE.Matrix4().lookAt(camPos, tmp.copy(smp.p).addScaledVector(smp.t, 4), smp.up)
    qTarget.setFromRotationMatrix(m)
  }
  cam.position.lerp(camPos, first ? 1 : 1 - Math.exp(-dt * 20))
  cam.quaternion.slerp(qTarget, first ? 1 : 1 - Math.exp(-dt * 10))
  first = false
  cam.rotateY(look.yaw)
  cam.rotateX(look.pitch)
  // Tiny rumble while moving, felt more at speed
  if (riding.value && !reduced) cam.position.addScaledVector(smp.up, Math.sin(elapsed * 40) * 0.006 * (v / 10))

  // Goal signs bob gently
  root.children.forEach(c => c.children?.forEach(o => { if (o.userData.base !== undefined) o.position.y = o.userData.base + Math.sin(elapsed * 0.8 + o.id) * 0.25 }))
})
</script>

<template>
  <primitive :object="root" />
</template>
