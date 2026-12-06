import * as THREE from 'three'

/**
 * Roller-coaster world (placeholder art, minimalist-realistic).
 * The track is generated from the number of timeline stations, so adding a job
 * in experience.yml adds a station, a hill and a building automatically.
 */

export interface TrackSample { p: THREE.Vector3, t: THREE.Vector3, up: THREE.Vector3, right: THREE.Vector3 }
export interface Track {
  samples: TrackSample[]
  step: number
  length: number
  /** Arc distance of each station (index 0 = first timeline stop). */
  stationS: number[]
  /** Where the built track ends and the unfinished "future" scaffolding begins. */
  endPoint: THREE.Vector3
  endDir: THREE.Vector3
  at: (s: number, out?: TrackSample) => TrackSample
}

const dirOf = (h: number) => new THREE.Vector3(Math.sin(h), 0, -Math.cos(h))

/**
 * Lays out: boarding → [station → hill/turn]… → (loop before the current job) → climb into the sky → future station.
 * `loopBefore` = index of the station that is preceded by a vertical loop.
 */
export function buildTrack(stationCount: number, loopBefore: number): Track {
  const pts: THREE.Vector3[] = []
  const marks: THREE.Vector3[] = []
  const loopEnds: THREE.Vector3[] = [] // [entry, exit] of the vertical loop
  const pos = new THREE.Vector3(0, 2, 12)
  let h = 0
  const push = () => pts.push(pos.clone())
  const fwd = (d: number, dy = 0) => { pos.addScaledVector(dirOf(h), d); pos.y += dy; push() }

  push(); fwd(10) // boarding platform

  for (let i = 0; i < stationCount; i++) {
    const last = i === stationCount - 1
    if (last) {
      // The future: a long climb into the evening sky, then the track simply stops.
      for (const dy of [2, 4, 6, 7, 7, 7, 6]) fwd(11, dy)
      fwd(8, 1); fwd(7)
      marks.push(pos.clone())
      fwd(7); fwd(5)
      break
    }

    // Station: a flat, straight run
    fwd(7); marks.push(pos.clone()); fwd(7)

    if (i + 1 === loopBefore) {
      // Run-up, then a vertical loop that drifts sideways so the track clears itself.
      fwd(12, 0); fwd(10, -0.6)
      const R = 7.5
      const base = pos.clone(), d = dirOf(h), side = new THREE.Vector3(-d.z, 0, d.x)
      loopEnds.push(base.clone())
      for (let k = 1; k <= 8; k++) {
        const th = (k / 8) * Math.PI * 2
        pts.push(base.clone()
          .addScaledVector(d, Math.sin(th) * R)
          .add(new THREE.Vector3(0, R * (1 - Math.cos(th)), 0))
          .addScaledVector(side, (k / 8) * 3.2))
      }
      pos.copy(pts[pts.length - 1]!)
      loopEnds.push(pos.clone())
      fwd(10, 0.6); fwd(10)
      continue
    }

    if (i === stationCount - 2) { fwd(8); continue } // straight into the final climb

    // Hill with a turn: alternate left/right so the ride snakes forward.
    const turn = (i % 2 ? 1 : -1) * (0.55 + (i % 3) * 0.1)
    const H = 8 + Math.min(i, 6) * 1.6
    fwd(9, H * 0.45)
    h += turn / 2; fwd(9, H * 0.55)
    h += turn / 2; fwd(11, -H * 0.8)
    fwd(9, -H * 0.2)
    fwd(8)
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
  const length = curve.getLength()
  const step = 0.25
  const n = Math.ceil(length / step)

  const pointsT = Array.from({ length: n + 1 }, (_, i) => {
    const u = Math.min(1, (i * step) / length)
    return { p: curve.getPointAt(u), t: curve.getTangentAt(u).normalize() }
  })
  const nearestIdx = (v: THREE.Vector3) => {
    let best = 0, bd = Infinity
    pointsT.forEach((x, i) => { const d = x.p.distanceToSquared(v); if (d < bd) { bd = d; best = i } })
    return best
  }
  const [loopIn, loopOut] = loopEnds.length === 2 ? [nearestIdx(loopEnds[0]!), nearestIdx(loopEnds[1]!)] : [-1, -1]

  // Frames: world-up everywhere (the track stays level), except inside the loop where "up" is
  // parallel-transported so the cart goes upside down, then eased back to level over ~10 m.
  const samples: TrackSample[] = []
  const worldUp = (t: THREE.Vector3) => new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize()
  let up = new THREE.Vector3(0, 1, 0)
  const ease = 40
  pointsT.forEach(({ p, t }, i) => {
    const level = worldUp(t)
    const inLoop = loopIn >= 0 && i >= loopIn - 8 && i <= loopOut + ease
    if (inLoop) {
      up = up.clone().addScaledVector(t, -up.dot(t)).normalize()
      if (i > loopOut) up.lerp(level, (i - loopOut) / ease).addScaledVector(t, -up.dot(t)).normalize()
    }
    else up = level
    samples.push({ p, t, up: up.clone(), right: new THREE.Vector3().crossVectors(t, up).normalize() })
  })

  // Bank into turns (not in the loop), smoothed so it eases in and out.
  const heading = samples.map(s => Math.atan2(s.t.x, -s.t.z))
  const rawBank = samples.map((s, i) => {
    if (i === 0 || Math.abs(s.t.y) > 0.5 || (i >= loopIn - 8 && i <= loopOut + ease)) return 0
    let dh = heading[i]! - heading[i - 1]!
    dh = Math.atan2(Math.sin(dh), Math.cos(dh))
    return THREE.MathUtils.clamp((-dh / step) * 5, -0.55, 0.55)
  })
  const W = 40
  samples.forEach((s, i) => {
    let sum = 0, c = 0
    for (let k = Math.max(0, i - W); k <= Math.min(samples.length - 1, i + W); k++) { sum += rawBank[k]!; c++ }
    const bank = sum / c
    if (Math.abs(bank) > 1e-3) {
      s.up = s.up.clone().applyAxisAngle(s.t, bank)
      s.right = new THREE.Vector3().crossVectors(s.t, s.up).normalize()
    }
  })

  // Station distances: nearest sample to each mark
  const stationS = marks.map((m) => {
    let best = 0, bd = Infinity
    samples.forEach((s, i) => { const d = s.p.distanceToSquared(m); if (d < bd) { bd = d; best = i } })
    return best * step
  })

  const at = (s: number, out?: TrackSample) => {
    const f = THREE.MathUtils.clamp(s / step, 0, samples.length - 1)
    const i = Math.floor(f), k = f - i
    const a = samples[i]!, b = samples[Math.min(samples.length - 1, i + 1)]!
    const o = out ?? { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3(), right: new THREE.Vector3() }
    o.p.lerpVectors(a.p, b.p, k); o.t.lerpVectors(a.t, b.t, k).normalize()
    o.up.lerpVectors(a.up, b.up, k).normalize(); o.right.crossVectors(o.t, o.up).normalize()
    return o
  }

  const lastS = samples[samples.length - 1]!
  return { samples, step, length, stationS, endPoint: lastS.p.clone(), endDir: lastS.t.clone(), at }
}

// ---------- Track meshes ----------
const steel = new THREE.MeshStandardMaterial({ color: '#efe9df', roughness: 0.35, metalness: 0.55 })
const steelDark = new THREE.MeshStandardMaterial({ color: '#d9d2c6', roughness: 0.5, metalness: 0.4 })

export function buildTrackMesh(track: Track) {
  const g = new THREE.Group()
  const every = 4 // one tube point per metre
  const sel = track.samples.filter((_, i) => i % every === 0)
  const tube = (offset: (s: TrackSample) => THREE.Vector3, r: number, mat: THREE.Material) => {
    const c = new THREE.CatmullRomCurve3(sel.map(offset))
    return new THREE.Mesh(new THREE.TubeGeometry(c, sel.length * 2, r, 8, false), mat)
  }
  g.add(
    tube(s => s.p.clone().addScaledVector(s.right, 0.55), 0.065, steel),
    tube(s => s.p.clone().addScaledVector(s.right, -0.55), 0.065, steel),
    tube(s => s.p.clone().addScaledVector(s.up, -0.42), 0.17, steelDark),
  )

  // Cross ties every ~1.2 m
  const ties = track.samples.filter((_, i) => i % 5 === 0)
  const tieMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.07, 0.14), steelDark, ties.length)
  const m = new THREE.Matrix4(), basis = new THREE.Matrix4()
  ties.forEach((s, i) => {
    basis.makeBasis(s.right, s.up, s.t.clone().negate())
    m.copy(basis).setPosition(s.p.clone().addScaledVector(s.up, -0.2))
    tieMesh.setMatrixAt(i, m)
  })
  g.add(tieMesh)

  // Supports down to the ground (skipped where the track is upside down)
  const sup = track.samples.filter((s, i) => i % 28 === 0 && s.up.y > 0.6 && s.p.y > 1.2)
  const supMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.14, 1, 8).translate(0, 0.5, 0), steelDark, sup.length)
  sup.forEach((s, i) => {
    const top = s.p.clone().addScaledVector(s.up, -0.5)
    m.compose(new THREE.Vector3(top.x, 0, top.z), new THREE.Quaternion(), new THREE.Vector3(1, Math.max(0.1, top.y), 1))
    supMesh.setMatrixAt(i, m)
  })
  g.add(supMesh)
  return g
}

export function buildCart() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.6), new THREE.MeshStandardMaterial({ color: '#1f1f22', roughness: 0.35, metalness: 0.3 }))
  body.position.y = 0.4
  const oak = new THREE.MeshStandardMaterial({ color: '#b8916a', roughness: 0.6 })
  for (const z of [1.1]) { // rear seat only; the camera is the front-seat rider
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.12), oak); seat.position.set(0, 0.85, z); g.add(seat)
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe6b0', emissiveIntensity: 2 }))
  lamp.position.set(0, 0.45, -1.75)
  const headlight = new THREE.SpotLight('#ffe6b0', 0, 40, 0.5, 0.6, 1.2)
  headlight.position.copy(lamp.position)
  headlight.target.position.set(0, -1, -12)
  g.add(body, lamp, headlight, headlight.target)
  return { group: g, headlight }
}

// ---------- Scenery ----------
function windowTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256)
  for (let y = 8; y < 256; y += 16) for (let x = 8; x < 128; x += 16) {
    if (Math.random() < 0.55) { g.fillStyle = `rgba(255,${200 + Math.random() * 40},${140 + Math.random() * 40},1)`; g.fillRect(x, y, 8, 9) }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}
export const buildingMat = new THREE.MeshStandardMaterial({ color: '#d9d4ca', roughness: 0.85, emissive: '#ffd59a', emissiveIntensity: 0 })

export function buildGround(isClear: (x: number, z: number) => boolean = () => true) {
  const g = new THREE.Group()
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshStandardMaterial({ color: '#a5a88c', roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  g.add(ground)
  // Soft distant hills
  const hillMat = new THREE.MeshStandardMaterial({ color: '#8f9478', roughness: 1 })
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3, r = 260 + Math.random() * 160
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat)
    hill.scale.set(60 + Math.random() * 80, 18 + Math.random() * 40, 60 + Math.random() * 60)
    hill.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 120)
    g.add(hill)
  }
  // Simple trees (cone + trunk) scattered for scale
  const leaf = new THREE.MeshStandardMaterial({ color: '#6f7a58', roughness: 1 })
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 5, 8).translate(0, 3.5, 0), leaf, 220)
  const m = new THREE.Matrix4()
  for (let i = 0; i < trees.count; i++) {
    let x = 0, z = 0, tries = 0
    do { x = (Math.random() - 0.5) * 300; z = 40 - Math.random() * 420 } while (!isClear(x, z) && ++tries < 20)
    const s = 0.6 + Math.random() * 0.9
    m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))
    trees.setMatrixAt(i, m)
  }
  g.add(trees)
  return { group: g, trees }
}

/** Station platform, billboard (the "exhibit") and a building that grows taller with the career. */
export function buildStation(s: TrackSample, tex: THREE.Texture, index: number, kind: 'education' | 'job' | 'future') {
  const g = new THREE.Group()
  const concrete = new THREE.MeshStandardMaterial({ color: '#cfc9be', roughness: 0.95 })
  const flatRight = new THREE.Vector3(s.right.x, 0, s.right.z).normalize()
  const flatT = new THREE.Vector3(s.t.x, 0, s.t.z).normalize()
  const yaw = Math.atan2(-flatT.x, -flatT.z)

  if (kind !== 'future') {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 13), concrete)
    plat.position.copy(s.p).addScaledVector(flatRight, 2.3).setY(s.p.y - 0.6); plat.rotation.y = yaw
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#e6e1d7', roughness: 0.7 }))
    canopy.position.copy(plat.position).setY(s.p.y + 3.2).addScaledVector(flatRight, -0.4); canopy.rotation.y = yaw
    g.add(plat, canopy)
    for (const dz of [-5, 5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3), steelDark)
      post.position.copy(plat.position).addScaledVector(flatT, dz).addScaledVector(flatRight, 1.1).setY(s.p.y + 1.55)
      g.add(post)
    }
  }

  // Billboard ahead-left of the stop, angled toward the rider so it's in view without turning
  const board = new THREE.Group()
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.4, 0.12), new THREE.MeshStandardMaterial({ color: '#1d1c1a', roughness: 0.5 }))
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }))
  face.position.z = 0.07
  board.add(frame, face)
  const bpos = s.p.clone().addScaledVector(flatRight, -5).addScaledVector(flatT, 11)
  board.position.copy(bpos).setY(s.p.y + 3.4)
  board.lookAt(s.p.clone().setY(s.p.y + 2.2))
  if (kind !== 'future') {
    for (const dx of [-1.5, 1.5]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, s.p.y + 0.8).translate(0, -(s.p.y + 0.8) / 2, 0), steelDark)
      leg.position.set(dx, -2.7, -0.05); board.add(leg)
    }
  }
  g.add(board)

  // Building: low campus for studies, then taller towers for each job
  if (kind !== 'future') {
    const h = kind === 'education' ? 7 : 9 + index * 3.5
    const w = kind === 'education' ? 22 : 10
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), buildingMat)
    b.position.copy(s.p).addScaledVector(flatRight, -22).addScaledVector(flatT, -4).setY(h / 2)
    b.rotation.y = yaw
    g.add(b)
  }
  return { group: g, board }
}

/** Unfinished track + scaffolding past the end, and glowing goal signs. */
export function buildFuture(track: Track, goals: THREE.Texture[]) {
  const g = new THREE.Group()
  const d = new THREE.Vector3(track.endDir.x, 0, track.endDir.z).normalize()
  const side = new THREE.Vector3(-d.z, 0, d.x)
  const pipe = new THREE.CylinderGeometry(0.06, 0.06, 1, 6)
  const poles = new THREE.InstancedMesh(pipe, steelDark, 400)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion()
  let k = 0
  const put = (a: THREE.Vector3, b: THREE.Vector3) => {
    if (k >= poles.count) return
    const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b)
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    m.compose(mid, q, new THREE.Vector3(1, len, 1)); poles.setMatrixAt(k++, m)
  }
  // Scaffold tower continuing where the rails stop
  const top = track.endPoint.y
  for (let i = 0; i < 4; i++) {
    const c = track.endPoint.clone().addScaledVector(d, 2 + i * 3)
    for (const sx of [-1.2, 1.2]) {
      const base = c.clone().addScaledVector(side, sx)
      put(base.clone().setY(0), base.clone().setY(top - 0.5))
      for (let y = 4; y < top; y += 5) {
        put(base.clone().setY(y), c.clone().addScaledVector(side, -sx).setY(y))
        put(base.clone().setY(y), base.clone().addScaledVector(d, 3).setY(y + 5))
      }
    }
  }
  poles.count = k
  g.add(poles)
  // A couple of loose rail segments floating in place, waiting to be built
  for (let i = 0; i < 3; i++) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3, 8), steel)
    rail.position.copy(track.endPoint).addScaledVector(d, 3 + i * 3.4).addScaledVector(side, i % 2 ? 0.55 : -0.55).setY(top + 0.3 + i * 0.25)
    rail.rotation.set(Math.PI / 2 + 0.1 * i, Math.atan2(d.x, d.z), 0.1 * i)
    g.add(rail)
  }
  // Goal signs floating ahead, glowing at night
  goals.forEach((tex, i) => {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    sign.position.copy(track.endPoint).addScaledVector(d, 14 + i * 6).addScaledVector(side, (i % 2 ? 1 : -1) * (3 + i)).setY(top + 3 + i * 2.2)
    sign.lookAt(track.endPoint.clone().setY(top + 2))
    sign.userData.base = sign.position.y
    g.add(sign)
  })
  return g
}

/** Glowing text sign for future goals. */
export function makeSignTexture(text: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 614
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(18,20,38,0.72)'; g.beginPath(); g.roundRect(8, 8, 1008, 598, 40); g.fill()
  g.strokeStyle = 'rgba(255,214,160,0.9)'; g.lineWidth = 4; g.stroke()
  g.fillStyle = '#ffe2b8'; g.font = '300 76px Fraunces, Georgia, serif'; g.textBaseline = 'middle'; g.textAlign = 'center'
  const words = text.split(' '); const lines: string[] = []; let line = ''
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > 880 && line) { lines.push(line); line = w } else line = t }
  lines.push(line)
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, 512, 307 + (i - (Math.min(lines.length, 4) - 1) / 2) * 92))
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function buildStars(count = 1600) {
  const pos = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.9 + 0.05
    v.normalize().multiplyScalar(700)
    pos.set([v.x, v.y, v.z], i * 3)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })
  return { points: new THREE.Points(geo, mat), material: mat }
}

/** Sky over the ride: morning (studies) → golden hour → dusk (today) → night (the future). */
const SKY = [
  { at: 0.0, sky: '#cfe2ea', sun: '#fff4e2', sunI: 2.4, hemi: 1.1, night: 0 },
  { at: 0.45, sky: '#f0d2ad', sun: '#ffcf96', sunI: 2.0, hemi: 0.95, night: 0 },
  { at: 0.72, sky: '#c58a86', sun: '#ff9f6e', sunI: 1.2, hemi: 0.7, night: 0.25 },
  { at: 0.86, sky: '#4b3f63', sun: '#b07aa0', sunI: 0.4, hemi: 0.45, night: 0.7 },
  { at: 1.0, sky: '#0d1124', sun: '#5a6aa0', sunI: 0.12, hemi: 0.28, night: 1 },
]
export function skyAt(p: number) {
  let i = 0
  while (i < SKY.length - 2 && p > SKY[i + 1]!.at) i++
  const a = SKY[i]!, b = SKY[i + 1]!
  const k = THREE.MathUtils.clamp((p - a.at) / (b.at - a.at), 0, 1)
  return {
    sky: new THREE.Color(a.sky).lerp(new THREE.Color(b.sky), k),
    sun: new THREE.Color(a.sun).lerp(new THREE.Color(b.sun), k),
    sunI: THREE.MathUtils.lerp(a.sunI, b.sunI, k),
    hemi: THREE.MathUtils.lerp(a.hemi, b.hemi, k),
    night: THREE.MathUtils.lerp(a.night, b.night, k),
  }
}

export function setBuildingNight(night: number) {
  if (!buildingMat.emissiveMap) { buildingMat.emissiveMap = windowTexture(); buildingMat.needsUpdate = true }
  buildingMat.emissiveIntensity = night * 1.6
}
