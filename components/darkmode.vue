<template>
  <button 
    type="button"
    @click="handleClick" 
    :aria-label="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'"
    :title="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'"
  >
    <template v-if="!isDarkMode">
      <span>🌙 Dark Mode</span>
    </template>
    
    <template v-else>
      <span>☀️ Light Mode</span>
    </template>
  </button>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const LIGHTS_OUT = 'dark-mode'

const isDarkMode = ref(false)

const toggleDarkMode = (forceValue = null) => {
  const shouldBeDark = forceValue ?? !document.body.hasAttribute(LIGHTS_OUT)
  
  document.body.toggleAttribute(LIGHTS_OUT, shouldBeDark)
  
  isDarkMode.value = shouldBeDark
  
  localStorage.setItem(LIGHTS_OUT, shouldBeDark.toString())
  
  return shouldBeDark
}

onMounted(() => {
  if (!process.client) return
  
  // Check storage first, then system preference
  const stored = localStorage.getItem(LIGHTS_OUT)
  const shouldBeDark = stored !== null 
    ? stored === 'true'
    : window.matchMedia('(prefers-color-scheme: dark)').matches
  
  toggleDarkMode(shouldBeDark)
})

const handleClick = () => toggleDarkMode()
</script>
