<script setup>
import { Flame, Radar, Rocket, Search, Sparkles } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import RepositoryCard from '@/components/RepositoryCard.vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const router = useRouter()
const query = ref('')
const repositories = ref(fallbackRepositories)

const weeklyTrending = computed(() => repositories.value.slice(0, 2))
const explodingNow = computed(() => repositories.value.slice(2, 4))

async function loadRepositories() {
  try {
    const data = await repositoryApi.list({
      sort: 'stars',
      order: 'desc',
      page: 1,
      limit: 8,
    })
    repositories.value = data?.items?.length ? data.items : fallbackRepositories
  } catch {
    repositories.value = fallbackRepositories
  }
}

function search() {
  const keyword = query.value.trim()
  router.push({
    path: '/search',
    query: keyword ? { q: keyword } : {},
  })
}

onMounted(loadRepositories)
</script>

<template>
  <PublicLayout>
    <main class="home-main">
      <section class="hero-section">
        <h1>Discover the fastest-growing AI repositories</h1>
        <p>Real-time analytics and intelligence on the open-source AI ecosystem. Track trending models, frameworks, and datasets.</p>

        <form class="command-search" @submit.prevent="search">
          <Search :size="24" />
          <input v-model="query" type="search" placeholder="Search repos, users, or topics..." />
          <kbd>Enter</kbd>
        </form>

        <div class="popular-topics" aria-label="Popular topics">
          <span>Popular:</span>
          <button type="button">LLM</button>
          <button type="button">Agentic Frameworks</button>
          <button type="button">RAG</button>
          <button type="button">Datasets</button>
        </div>
      </section>

      <section class="content-grid">
        <div class="main-column">
          <div class="section-title">
            <h2><Flame :size="26" /> Weekly Trending</h2>
            <RouterLink to="/trending">View all →</RouterLink>
          </div>

          <div class="repo-grid">
            <RepositoryCard v-for="repo in weeklyTrending" :key="repo.id" :repository="repo" />
          </div>

          <div class="section-title lower">
            <h2><Rocket :size="26" /> Exploding Now</h2>
          </div>

          <div class="ranking-list">
            <article v-for="(repo, index) in explodingNow" :key="repo.id" class="ranking-row">
              <span class="rank">{{ index + 1 }}</span>
              <div>
                <strong>{{ repo.name }}</strong>
                <p>{{ repo.readmeSummary || repo.description }}</p>
              </div>
              <span class="velocity-number">+{{ index === 0 ? '340' : '210' }}%</span>
              <svg viewBox="0 0 120 36" role="img" aria-label="Velocity sparkline">
                <polyline points="2,28 25,25 48,29 72,16 94,20 118,6" />
              </svg>
            </article>
          </div>
        </div>

        <aside class="insight-column">
          <article class="brief-card">
            <div class="brief-title">
              <Sparkles :size="22" />
              <strong>Intelligence Brief</strong>
            </div>
            <p>
              This week shows a massive pivot towards on-device SLMs. Rust-based inference engines grew by 42% in collective stars, while monolithic model stacks slowed.
            </p>
          </article>

          <article class="brief-card">
            <h2><Radar :size="22" /> Weekly Preview</h2>
            <div class="radar-item">
              <strong>Meta Llama 3.1 tooling</strong>
              <span>Community fine-tuning scripts emerging rapidly.</span>
            </div>
            <div class="radar-item">
              <strong>Ollama v0.2 Release</strong>
              <span>Spike in ecosystem plugins following concurrency update.</span>
            </div>
            <RouterLink class="wide-link" to="/weekly-radar">Read Weekly Report</RouterLink>
          </article>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
