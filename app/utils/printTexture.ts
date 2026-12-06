import * as THREE from 'three'

/**
 * Draws a minimalist "gallery print" (kicker, big serif title, details) onto a canvas texture.
 * Used for gallery artworks and coaster billboards, so text stays crisp without 3D font files.
 */
export function makePrintTexture(o: {
  kicker?: string
  title: string
  subtitle?: string
  lines?: string[]
  bg?: string
  ink?: string
  accent?: string
  w?: number
  h?: number
}) {
  const w = o.w ?? 1024, h = o.h ?? 1280
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  const ink = o.ink ?? '#1b1b1a'

  g.fillStyle = o.bg ?? '#f3f1ec'
  g.fillRect(0, 0, w, h)

  // Abstract composition: one large soft circle + a thin rule, so each print reads as artwork.
  const accent = o.accent ?? '#b8916a'
  const grad = g.createRadialGradient(w * 0.68, h * 0.3, 10, w * 0.68, h * 0.3, w * 0.42)
  grad.addColorStop(0, accent + 'cc'); grad.addColorStop(1, accent + '00')
  g.fillStyle = grad
  g.beginPath(); g.arc(w * 0.68, h * 0.3, w * 0.42, 0, Math.PI * 2); g.fill()

  const pad = w * 0.09
  g.fillStyle = ink
  g.textBaseline = 'top'
  let y = h * 0.52

  if (o.kicker) {
    g.globalAlpha = 0.55
    g.font = `500 ${w * 0.026}px Inter, sans-serif`
    g.fillText(o.kicker.toUpperCase().split('').join(' '), pad, y)
    g.globalAlpha = 1
    y += w * 0.06
  }

  g.font = `300 ${w * 0.075}px Fraunces, Georgia, serif`
  for (const line of wrap(g, o.title, w - pad * 2)) { g.fillText(line, pad, y); y += w * 0.085 }

  if (o.subtitle) {
    y += w * 0.01
    g.globalAlpha = 0.75
    g.font = `italic 300 ${w * 0.036}px Fraunces, Georgia, serif`
    g.fillText(o.subtitle, pad, y)
    g.globalAlpha = 1
    y += w * 0.06
  }

  g.fillRect(pad, y + w * 0.02, w * 0.12, 3)
  y += w * 0.07

  g.font = `400 ${w * 0.027}px Inter, sans-serif`
  g.globalAlpha = 0.8
  for (const l of o.lines ?? []) {
    for (const line of wrap(g, l, w - pad * 2)) {
      if (y > h - pad) break
      g.fillText(line, pad, y); y += w * 0.04
    }
    y += w * 0.012
  }
  g.globalAlpha = 1

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word
    if (g.measureText(t).width > max && line) { out.push(line); line = word } else line = t
  }
  if (line) out.push(line)
  return out
}

/** Soft radial blob texture: fake spotlight pools, particles, glow sprites. */
export function makeGlowTexture(size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.4, 'rgba(255,255,255,0.35)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(c)
}

export async function waitForFonts() {
  if (typeof document === 'undefined' || !document.fonts) return
  await Promise.race([
    Promise.all([
      document.fonts.load('300 40px Fraunces'),
      document.fonts.load('italic 300 40px Fraunces'),
      document.fonts.load('400 40px Inter'),
    ]),
    new Promise(r => setTimeout(r, 1500)),
  ])
}
