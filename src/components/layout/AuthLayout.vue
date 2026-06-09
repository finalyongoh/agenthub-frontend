<script setup>
import AppFooter from './AppFooter.vue'
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="auth-frame">
    <AppHeader />
    <main class="auth-main">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>
