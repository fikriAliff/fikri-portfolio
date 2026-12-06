<script setup lang="ts">
import type { Profile } from '~/types/resume'
const props = defineProps<{ contact: Profile['contact'] }>()
const links = computed(() => [
  { label: 'Email', href: `mailto:${props.contact.email}` },
  { label: 'LinkedIn', href: props.contact.linkedin },
  { label: 'GitHub', href: props.contact.github },
].filter(l => filled(l.href)))
</script>

<template>
  <div class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
    <a v-for="l in links" :key="l.label" :href="l.href" target="_blank" rel="noopener" class="underline decoration-current/30 underline-offset-4 hover:decoration-current">{{ l.label }}</a>
  </div>
</template>
