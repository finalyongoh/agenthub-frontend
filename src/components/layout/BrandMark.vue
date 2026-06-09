<script setup>
import { Network } from '@lucide/vue'
</script>

<template>
  <RouterLink class="brand" to="/">
    <span class="brand-icon">
      <Network :size="24" />
    </span>
    <span>AgentHub</span>
  </RouterLink>
</template>
