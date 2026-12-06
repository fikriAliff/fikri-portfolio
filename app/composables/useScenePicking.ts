import * as THREE from 'three'
import { useTres } from '@tresjs/core'

/**
 * Drag-to-look + click/hover picking for a Tres scene.
 * Objects become clickable by setting `obj.userData.onClick`; hover uses `userData.onHover`.
 * A press that moves more than a few pixels counts as a drag (look around), not a click.
 */
export function useScenePicking(opts: { onDrag?: (dx: number, dy: number, pointerType: string) => void }) {
  const { camera, renderer } = useTres()
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const clickables: THREE.Object3D[] = []
  let hovered: THREE.Object3D | null = null
  let down: { x: number, y: number, moved: boolean } | null = null

  const hit = (e: PointerEvent) => {
    const cam = camera.value
    const el = renderer.domElement as HTMLCanvasElement
    if (!cam) return null
    const rect = el.getBoundingClientRect()
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(ndc, cam)
    const hits = raycaster.intersectObjects(clickables, true)
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object
      while (o && !o.userData.onClick) o = o.parent
      if (o) return o
    }
    return null
  }

  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, moved: false } }
  const onMove = (e: PointerEvent) => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y
      if (Math.abs(dx) + Math.abs(dy) > 4) down.moved = true
      if (down.moved) { opts.onDrag?.(e.movementX, e.movementY, e.pointerType) }
      return
    }
    const o = hit(e)
    if (o !== hovered) {
      hovered?.userData.onHover?.(false)
      hovered = o
      o?.userData.onHover?.(true)
      ;(renderer.domElement as HTMLElement).style.cursor = o ? 'pointer' : 'grab'
    }
  }
  const onUp = (e: PointerEvent) => {
    if (down && !down.moved) hit(e)?.userData.onClick?.()
    down = null
  }

  onMounted(() => {
    const el = renderer.domElement as HTMLElement
    el.style.cursor = 'grab'
    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  })
  onBeforeUnmount(() => {
    const el = renderer.domElement as HTMLElement
    el.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  })

  return { clickables }
}

/** Tracks held keys (WASD / arrows / space / shift). */
export function useKeys() {
  const keys = new Set<string>()
  const d = (e: KeyboardEvent) => { if (!(e.target instanceof HTMLInputElement)) keys.add(e.code) }
  const u = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => keys.clear()
  onMounted(() => { addEventListener('keydown', d); addEventListener('keyup', u); addEventListener('blur', blur) })
  onBeforeUnmount(() => { removeEventListener('keydown', d); removeEventListener('keyup', u); removeEventListener('blur', blur) })
  return keys
}
