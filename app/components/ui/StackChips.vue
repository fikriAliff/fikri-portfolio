<script setup lang="ts">
const props = defineProps<{ stack?: string[], dark?: boolean }>()
const items = computed(() => (props.stack ?? []).filter(filled))
</script>

<template>
  <div v-if="items.length" class="mt-5 flex flex-wrap gap-1.5">
    <span
      v-for="s in items" :key="s"
      class="rounded-full px-2.5 py-1 text-xs"
      :class="dark ? 'bg-white/10' : 'bg-plaster'"
    >{{ s }}</span>
  </div>
</template>
