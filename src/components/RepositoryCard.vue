<script setup>
import { ExternalLink, Star, TrendingUp } from '@lucide/vue'
import ScoreHelp from '@/components/ScoreHelp.vue'

defineProps({
  repository: {
    type: Object,
    required: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
})

function formatNumber(value) {
  if (!value) return '0'
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
  return String(value)
}
</script>

<template>
  <article class="repo-card" :class="{ compact }">
    <div class="repo-head">
      <div class="repo-logo">{{ repository.owner?.slice(0, 3) || 'org' }}</div>
      <div>
        <h3>
          <RouterLink v-if="repository.id" :to="`/repositories/${repository.id}`">
            {{ repository.name }}
          </RouterLink>
          <span v-else>{{ repository.name }}</span>
        </h3>
        <p>{{ repository.readmeSummary || repository.agentCategory || repository.fullName }}</p>
      </div>
      <a class="star-pill" :href="repository.htmlUrl" target="_blank" rel="noreferrer">
        <Star :size="15" />
        {{ formatNumber(repository.stars) }}
      </a>
    </div>

    <p class="repo-description">{{ repository.descriptionKo || repository.description }}</p>

    <div class="repo-divider"></div>

    <div class="repo-meta">
      <div class="tag-row">
        <span v-if="repository.language" class="tag">{{ repository.language }}</span>
        <span v-for="topic in repository.topics?.slice(0, 2)" :key="topic" class="tag">{{
          topic
        }}</span>
      </div>
      <span class="velocity">
        <TrendingUp :size="14" />
        Score {{ repository.agentScore || 0 }}
        <ScoreHelp />
      </span>
    </div>

    <a
      class="card-link"
      :href="repository.htmlUrl"
      target="_blank"
      rel="noreferrer"
      aria-label="Open repository"
    >
      <ExternalLink :size="16" />
    </a>
  </article>
</template>
