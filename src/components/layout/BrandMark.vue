<script setup>
import agentHubIcon from '@/assets/agenthub-icon.png'
</script>

<template>
  <RouterLink class="brand" to="/">
    <span class="brand-icon">
      <img :src="agentHubIcon" alt="" />
    </span>
    <span>AgentHub</span>
  </RouterLink>
</template>
