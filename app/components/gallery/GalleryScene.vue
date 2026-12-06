<script setup lang="ts">
import * as THREE from 'three'
import gsap from 'gsap'
import { useLoop, useTres } from '@tresjs/core'
import { useAppStore } from '~/stores/app'
import type { Exhibit, Room } from '~/composables/useGallery'

/**
 * Room-by-room gallery built from primitives. In the art pass, each room shell can be
 * swapped for a Blender GLB with baked lighting; exhibit placement stays data-driven.
 */
const props = defineProps<{ exhibits: Exhibit[], rooms: Room[] }>()
const store = useAppStore()
const { index, near, auto } = useGalleryTour()
const { scene } = useTres()
const keys = useKeys()

const W = GALLERY.halfWidth, H = GALLERY.height, D = GALLERY.doorHalf, DH = GALLERY.doorH, T = GALLERY.wall
const root = new THREE.Group()

// ---------- Materials ----------
const plaster = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.95 })
const floorMat = new THREE.MeshStandardMaterial({ map: oakTexture(), roughness: 0.55 })
const skirtMat = new THREE.MeshStandardMaterial({ color: '#e2dfd8', roughness: 0.8 })
const stripMat = new THREE.MeshBasicMaterial({ color: '#fffaf0' })
const trimMat = new THREE.MeshStandardMaterial({ color: '#2b2a28', roughness: 0.6 })
const oak = new THREE.MeshStandardMaterial({ color: '#b8916a', roughness: 0.6 })
const steel = new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.4, metalness: 0.6 })
const frameMat = new THREE.MeshStandardMaterial({ color: '#1d1c1a', roughness: 0.5 })
const matMat = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.9 })
const glowTex = makeGlowTexture()

/** A wall across the hall at z, with an optional centred doorway. */
function crossWall(z: number, door: boolean) {
  const g = new THREE.Group()
  if (!door) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(W * 2, H, T), plaster); w.position.set(0, H / 2, z); g.add(w)
    return g
  }
  const sideW = W - D
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(sideW, H, T), plaster)
    w.position.set(s * (D + sideW / 2), H / 2, z); g.add(w)
    // Thin dark door frame: reads as "this way" from across the room.
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, DH, T + 0.04), trimMat); post.position.set(s * D, DH / 2, z); g.add(post)
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(D * 2, H - DH, T), plaster)
  lintel.position.set(0, DH + (H - DH) / 2, z); g.add(lintel)
  const top = new THREE.Mesh(new THREE.BoxGeometry(D * 2 + 0.06, 0.06, T + 0.04), trimMat); top.position.set(0, DH, z); g.add(top)
  return g
}

/** Room name sign: numbered title above the exit door, read as you walk in. */
function roomSign(room: Room, next?: Room) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#1b1b1a'; g.textBaseline = 'middle'; g.textAlign = 'center'
  g.globalAlpha = 0.45; g.font = '500 54px Inter, sans-serif'
  g.fillText(`ROOM ${room.number}`.split('').join(' '), 1024, 120)
  g.globalAlpha = 1; g.font = '300 170px Fraunces, Georgia, serif'
  g.fillText(room.label, 1024, 280)
  if (next) {
    g.globalAlpha = 0.5; g.font = '400 50px Inter, sans-serif'
    g.fillText(`Next: ${next.label}  →`, 1024, 440)
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  return new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
}

// ---------- Rooms ----------
props.rooms.forEach((room, i) => {
  const len = room.z0 - room.z1, mid = (room.z0 + room.z1) / 2
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, len + T), floorMat)
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, mid - T / 2)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, len + T), plaster)
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, mid - T / 2)
  root.add(floor, ceil)
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(len + T, H), plaster)
    wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * W, H / 2, mid - T / 2)
    const sk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, len), skirtMat); sk.position.set(s * (W - 0.02), 0.06, mid)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, len - 1.5), stripMat); strip.position.set(s * 3, H - 0.01, mid)
    root.add(wall, sk, strip)
  }
  if (i === 0) root.add(crossWall(room.z0 + T / 2, false))
  root.add(crossWall(room.z1 - T / 2, i < props.rooms.length - 1))

  // Bench in the larger rooms
  if (len > 13) {
    const b = new THREE.Group()
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 2.2), oak); top.position.y = 0.45
    for (const dz of [-0.9, 0.9]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.04), steel); leg.position.set(0, 0.21, dz); b.add(leg) }
    b.add(top); b.position.z = mid; root.add(b)
  }

  for (let z = room.z0 - 4; z > room.z1 + 1; z -= 8) {
    const p = new THREE.PointLight('#fff4e0', 5, 13, 1.6); p.position.set(0, H - 0.4, z); root.add(p)
  }
})
root.add(new THREE.HemisphereLight('#fffaf0', '#c9b9a3', 1.15))

// ---------- Exhibits ----------
const { clickables } = useScenePicking({ onDrag: (dx, dy, type) => { if (type !== 'touch') look(dx, dy) } })
const loader = new THREE.TextureLoader()
const placed: { stand: THREE.Vector3, yaw: number }[] = []

function frameMesh(w: number, h: number, map: THREE.Texture | null) {
  const g = new THREE.Group()
  const border = 0.06, mat = 0.12
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + mat * 2 + border * 2, h + mat * 2 + border * 2, 0.05), frameMat)
  const matte = new THREE.Mesh(new THREE.PlaneGeometry(w + mat * 2, h + mat * 2), matMat); matte.position.z = 0.026
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.85, color: map ? '#ffffff' : '#e8e6e1' }))
  pic.position.z = 0.028
  g.add(frame, matte, pic)
  return { group: g, pic }
}

onMounted(async () => {
  await waitForFonts()
  props.rooms.forEach((room, i) => {
    // Hangs on the exit wall's inner face (+z side), above the doorway.
    const sign = roomSign(room, props.rooms[i + 1])
    sign.position.set(0, (DH + H) / 2 + 0.02, room.z1 + 0.02)
    root.add(sign)
  })

  props.exhibits.forEach((ex, i) => {
    const g = new THREE.Group()
    for (const f of ex.frames) {
      if (f.kind === 'print') {
        const { group } = frameMesh(f.w, f.h, makePrintTexture(f.print!))
        group.position.set(f.dx, f.y, 0); g.add(group)
        continue
      }
      const { group, pic } = frameMesh(f.w, f.h, null)
      group.position.set(f.dx, f.y, 0); g.add(group)
      // Screenshot: fit inside the frame without stretching.
      loader.load(f.src!, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
        const img = tex.image as { width: number, height: number }
        const a = img.width / img.height, fa = f.w / f.h
        pic.scale.set(a >= fa ? 1 : a / fa, a >= fa ? fa / a : 1, 1)
        const m = pic.material as THREE.MeshStandardMaterial
        m.map = tex; m.color.set('#ffffff'); m.needsUpdate = true
      })
    }
    // Fake gallery spotlight: a warm additive pool on the wall behind the bay.
    const wash = new THREE.Mesh(
      new THREE.PlaneGeometry(ex.width * 1.3, 4.2),
      new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffe2b8', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }),
    )
    wash.position.set(0, 2.1, -0.02)
    g.add(wash)

    const left = ex.side === 'left'
    g.position.set(left ? -W + 0.03 : W - 0.03, 0, ex.z)
    g.rotation.y = left ? Math.PI / 2 : -Math.PI / 2
    const dist = THREE.MathUtils.clamp(ex.width * 0.85, 3.6, W * 2 - 1.2)

    g.userData.onClick = () => {
      auto.value = false
      if (index.value === i) store.open(ex.item) // already here: just reopen the details
      else index.value = i
    }
    g.userData.onHover = (on: boolean) => gsap.to(wash.material, { opacity: on ? 0.38 : 0.2, duration: 0.4 })
    clickables.push(g)
    placed[i] = { stand: new THREE.Vector3(left ? -W + dist : W - dist, 1.65, ex.z), yaw: left ? Math.PI / 2 : -Math.PI / 2 }
    root.add(g)
  })
})

// ---------- Movement ----------
const pos = new THREE.Vector3(0, 1.65, GALLERY.start - 1.4)
const view = { yaw: 0, pitch: -0.02 }
let tweening = false
const roomOf = (z: number) => props.rooms.findIndex(r => z <= r.z0 + 0.01 && z >= r.z1 - T - 0.01)

function look(dx: number, dy: number) {
  if (tweening) return
  view.yaw += dx * 0.0035
  view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.0025, -0.6, 0.5)
}
const wrapTo = (from: number, to: number) => {
  while (to - from > Math.PI) to -= Math.PI * 2
  while (to - from < -Math.PI) to += Math.PI * 2
  return to
}

watch(index, (i) => {
  const ex = props.exhibits[i], obj = placed[i]
  if (!ex || !obj) return
  store.open(ex.item)
  tweening = true
  // Wide screens: stand at an angle so the art sits beside the side panel.
  // Phones (portrait): stand further back, face it head-on, look slightly down so it sits above the bottom sheet.
  const narrow = window.innerWidth < 640
  const stand = obj.stand.clone()
  if (narrow) {
    const dist = Math.min(W * 2 - 1.2, Math.abs(stand.x - (ex.side === 'left' ? -W : W)) + 2.6)
    stand.x = ex.side === 'left' ? -W + dist : W - dist
  }
  const finalYaw = obj.yaw - (narrow ? 0 : 0.2)
  const pitch = narrow ? 0.22 : 0

  gsap.killTweensOf(pos); gsap.killTweensOf(view)
  const tl = gsap.timeline({ onComplete: () => { tweening = false } })
  if (roomOf(pos.z) === ex.room) {
    const d = THREE.MathUtils.clamp(Math.hypot(stand.x - pos.x, stand.z - pos.z) / 7, 1.1, 2.4)
    tl.to(pos, { x: stand.x, z: stand.z, duration: d, ease: 'power2.inOut' }, 0)
    tl.to(view, { yaw: wrapTo(view.yaw, finalYaw), pitch, duration: d, ease: 'power2.inOut' }, 0)
  } else {
    // Another room: step to the centre line, walk through the doorways, then turn to the work.
    const forward = stand.z < pos.z
    const travelYaw = wrapTo(view.yaw, forward ? 0 : Math.PI)
    const a = Math.abs(pos.x) / 5 + 0.35
    const b = THREE.MathUtils.clamp(Math.abs(stand.z - pos.z) / 8, 1, 3.2)
    tl.to(pos, { x: 0, duration: a, ease: 'power1.inOut' }, 0)
    tl.to(view, { yaw: travelYaw, pitch: 0, duration: a, ease: 'power1.inOut' }, 0)
    tl.to(pos, { z: stand.z + (forward ? 1.5 : -1.5), duration: b, ease: 'power1.inOut' })
    tl.to(pos, { x: stand.x, z: stand.z, duration: 1.1, ease: 'power2.out' })
    tl.to(view, { yaw: wrapTo(travelYaw, finalYaw), pitch, duration: 1.1, ease: 'power2.out' }, '<')
  }
})

const onKey = (e: KeyboardEvent) => {
  if (e.code === 'KeyE' && near.value >= 0) { auto.value = false; index.value = near.value }
}
onMounted(() => addEventListener('keydown', onKey))
onBeforeUnmount(() => removeEventListener('keydown', onKey))

const fwd = new THREE.Vector3(), right = new THREE.Vector3(), lookAt = new THREE.Vector3(), next = new THREE.Vector3()
const walls = props.rooms.slice(0, -1).map(r => r.z1 - T / 2)
const zMax = GALLERY.start - 0.6, zMin = props.rooms[props.rooms.length - 1]!.z1 + 0.6
const clearance = T / 2 + 0.35

const { onBeforeRender } = useLoop()
onBeforeRender(({ delta, camera }) => {
  const cam = camera.value
  if (!cam) return
  const dt = Math.min(delta, 0.05)
  const moving = ['KeyW', 'KeyS', 'KeyA', 'KeyD'].some(k => keys.has(k))

  if (!tweening && moving) {
    auto.value = false // walking yourself pauses the guided tour
    const speed = (keys.has('ShiftLeft') ? 5 : 2.6) * dt
    fwd.set(-Math.sin(view.yaw), 0, -Math.cos(view.yaw))
    right.set(-fwd.z, 0, fwd.x)
    next.copy(pos)
    if (keys.has('KeyW')) next.addScaledVector(fwd, speed)
    if (keys.has('KeyS')) next.addScaledVector(fwd, -speed)
    if (keys.has('KeyA')) next.addScaledVector(right, -speed)
    if (keys.has('KeyD')) next.addScaledVector(right, speed)
    next.x = THREE.MathUtils.clamp(next.x, -W + 0.7, W - 0.7)
    next.z = THREE.MathUtils.clamp(next.z, zMin, zMax)
    // Walls between rooms: you can only pass through the doorway.
    for (const wz of walls) {
      if (Math.abs(next.z - wz) < clearance && Math.abs(next.x) > D - 0.35) {
        if (Math.abs(pos.z - wz) >= clearance) next.z = pos.z
        else next.x = THREE.MathUtils.clamp(next.x, -(D - 0.35), D - 0.35)
      }
    }
    pos.copy(next)
  }

  const bob = moving && !tweening ? Math.sin(performance.now() * 0.009) * 0.025 : 0
  cam.position.set(pos.x, pos.y + bob, pos.z)
  lookAt.set(
    pos.x - Math.sin(view.yaw) * Math.cos(view.pitch),
    pos.y + Math.sin(-view.pitch),
    pos.z - Math.cos(view.yaw) * Math.cos(view.pitch),
  )
  cam.lookAt(lookAt)

  // Nearest work within ~3.5 m → "Press E" hint.
  let best = -1, bestD = 3.5
  placed.forEach((o, i) => {
    const d = Math.hypot(o.stand.x - pos.x, o.stand.z - pos.z)
    if (d < bestD) { bestD = d; best = i }
  })
  near.value = best
})

onMounted(() => {
  scene.value.background = new THREE.Color('#e9e6df')
  scene.value.fog = new THREE.Fog('#e9e6df', 22, 70)
})
onBeforeUnmount(() => { index.value = -1; near.value = -1 })

function oakTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512
  const g = c.getContext('2d')!
  const planks = 6
  for (let i = 0; i < planks; i++) {
    const l = 62 + Math.random() * 8
    g.fillStyle = `hsl(30 35% ${l}%)`
    g.fillRect((i * 512) / planks, 0, 512 / planks, 512)
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = `hsla(28 30% ${l - 12}% / 0.15)`
      g.beginPath()
      const x = (i * 512) / planks + Math.random() * (512 / planks)
      g.moveTo(x, 0); g.bezierCurveTo(x + 4, 170, x - 4, 340, x + 2, 512); g.stroke()
    }
    g.fillStyle = 'rgba(60,40,20,0.35)'
    g.fillRect((i * 512) / planks, 0, 1.5, 512)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2.4, 6)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
</script>

<template>
  <primitive :object="root" />
</template>
