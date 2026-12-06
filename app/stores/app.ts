import { defineStore } from 'pinia'
import type { PanelItem } from '~/types/resume'

export const useAppStore = defineStore('app', () => {
  /** What the side InfoPanel is showing; null = closed. */
  const panel = ref<PanelItem | null>(null)
  const open = (item: PanelItem | null) => { panel.value = item }
  const close = () => { panel.value = null }
  return { panel, open, close }
})
