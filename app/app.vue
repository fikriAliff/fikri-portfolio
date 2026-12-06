<script setup lang="ts">
// Apply the saved theme before first paint so light-mode visitors never see a dark flash.
useHead({
  htmlAttrs: { class: 'dark' },
  meta: [{ name: 'theme-color', content: '#0f1011' }],
  script: [{
    innerHTML: `try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`,
    tagPosition: 'head',
  }],
})
</script>

<template>
  <NuxtPage />
</template>
