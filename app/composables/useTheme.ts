/** Dark by default; the choice is remembered per visitor. */
export function useTheme() {
  const dark = useState('theme-dark', () => true)
  onMounted(() => { dark.value = document.documentElement.classList.contains('dark') })
  const toggle = () => {
    dark.value = !dark.value
    document.documentElement.classList.toggle('dark', dark.value)
    try { localStorage.setItem('theme', dark.value ? 'dark' : 'light') } catch {}
  }
  return { dark, toggle }
}
