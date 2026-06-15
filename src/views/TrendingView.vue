<script setup>
import { CalendarDays, ChevronRight, RefreshCw, SlidersHorizontal, Star, TrendingUp } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const loading = ref(false)
const repositories = ref(fallbackRepositories)
const filters = reactive({
  category: '',
  language: '',
  sort: 'stars',
  order: 'desc',
})

const categories = ['LLM', 'RAG', 'Datasets', 'Agentic Frameworks']
const popularTopics = ['Agentic Frameworks', 'RAG', 'Local SLMs', 'Benchmarks', 'MCP Tooling']

const featuredRepository = computed(() => repositories.value[0])
const feedRepositories = computed(() => repositories.value.slice(1))

function formatNumber(value) {
  if (!value) return '0'
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
  return String(value)
}

function weeklyVelocity(repository) {
  return Math.max(120, Math.round((repository.agentScore || 70) * 13))
}

async function loadRepositories() {
  loading.value = true
  try {
    const data = await repositoryApi.list({
      category: filters.category,
      language: filters.language,
      sort: filters.sort,
      order: filters.order,
      page: 1,
      limit: 12,
    })
    repositories.value = data?.items?.length ? data.items : fallbackRepositories
  } catch {
    repositories.value = fallbackRepositories
  } finally {
    loading.value = false
  }
}

onMounted(loadRepositories)
</script>

<template>
  <PublicLayout>
    <main class="page-shell explore-shell">
      <section class="explore-hero">
        <div>
          <p class="section-kicker">Explore</p>
          <h1>Here's what's popular in AI open source today</h1>
          <p>
            Discover rising repositories, topic shifts, and weekly momentum signals from the AgentHub intelligence feed.
          </p>
        </div>

        <div class="filter-bar">
          <div class="filter-title">
            <SlidersHorizontal :size="18" />
            <span>Filters</span>
          </div>
          <select v-model="filters.category" @change="loadRepositories">
            <option value="">All categories</option>
            <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
          </select>
          <select v-model="filters.language" @change="loadRepositories">
            <option value="">All languages</option>
            <option value="Python">Python</option>
            <option value="Rust">Rust</option>
            <option value="TypeScript">TypeScript</option>
          </select>
        </div>
      </section>

      <section class="explore-layout">
        <div class="explore-feed">
          <div class="list-toolbar">
            <strong>Trending repository</strong>
            <button class="mini-button" type="button" @click="loadRepositories">
              <RefreshCw :size="16" />
              {{ loading ? 'Refreshing' : 'Refresh' }}
            </button>
          </div>

          <RouterLink
            v-if="featuredRepository"
            class="featured-trend-card"
            :to="`/repositories/${featuredRepository.id}`"
          >
            <div class="trend-card-label">
              <TrendingUp :size="18" />
              Featured today
            </div>
            <h2>{{ featuredRepository.owner }} / {{ featuredRepository.name }}</h2>
            <p>{{ featuredRepository.description }}</p>
            <div class="trend-meta-row">
              <span><Star :size="16" /> {{ formatNumber(featuredRepository.stars) }}</span>
              <span>{{ featuredRepository.language }}</span>
              <span>{{ featuredRepository.agentCategory }}</span>
            </div>
          </RouterLink>

          <article class="topic-card">
            <div>
              <p class="trend-card-label">Popular topic</p>
              <h2>Agent runtime infrastructure</h2>
              <p>
                Lightweight orchestration, local retrieval, and protocol adapters are becoming the connective tissue for AI products.
              </p>
            </div>
            <RouterLink class="topic-link" to="/weekly-radar">
              Read weekly radar
              <ChevronRight :size="18" />
            </RouterLink>
          </article>

          <div class="explore-repo-list">
            <RouterLink
              v-for="repository in feedRepositories"
              :key="repository.id"
              class="explore-repo-card"
              :to="`/repositories/${repository.id}`"
            >
              <div class="repo-logo">{{ repository.owner?.slice(0, 3) || 'org' }}</div>
              <div class="explore-repo-body">
                <div class="explore-repo-title">
                  <h2>{{ repository.owner }} / {{ repository.name }}</h2>
                  <span><Star :size="15" /> {{ formatNumber(repository.stars) }}</span>
                </div>
                <p>{{ repository.description }}</p>
                <div class="tag-row">
                  <span v-if="repository.language" class="tag">{{ repository.language }}</span>
                  <span v-for="topic in repository.topics?.slice(0, 4)" :key="topic" class="tag">{{ topic }}</span>
                </div>
                <div class="explore-repo-footer">
                  <span><CalendarDays :size="15" /> Updated this week</span>
                  <span><TrendingUp :size="15" /> +{{ weeklyVelocity(repository) }} this week</span>
                </div>
              </div>
            </RouterLink>
          </div>
        </div>

        <aside class="explore-sidebar">
          <section class="brief-card">
            <h2>Popular topics</h2>
            <div class="topic-pill-list">
              <button
                v-for="topic in popularTopics"
                :key="topic"
                class="tag"
                type="button"
                @click="filters.category = topic === 'Local SLMs' || topic === 'Benchmarks' || topic === 'MCP Tooling' ? '' : topic; loadRepositories()"
              >
                {{ topic }}
              </button>
            </div>
          </section>

          <section class="brief-card">
            <p class="trend-card-label">Collection recommended</p>
            <h2>Fast-moving agent stacks</h2>
            <p>
              A curated watchlist for repositories with unusual star velocity, README movement, and agent-focused topic growth.
            </p>
            <RouterLink class="wide-link" to="/weekly-radar">Open collection</RouterLink>
          </section>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
