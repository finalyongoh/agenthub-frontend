<script setup>
import AppFooter from './AppFooter.vue'
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="app-frame">
    <div class="ambient-grid" aria-hidden="true"></div>
    <AppHeader />
    <slot />
    <AppFooter />
  </div>
</template>
