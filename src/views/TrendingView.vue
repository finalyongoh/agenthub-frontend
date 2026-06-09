<script setup>
import { Bookmark, RefreshCw, SlidersHorizontal, Sparkles } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import RepositoryCard from '@/components/RepositoryCard.vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const loading = ref(false)
const repositories = ref(fallbackRepositories)
const selectedId = ref('')
const detail = ref(null)
const analysisState = ref('')
const filters = reactive({
  category: '',
  language: '',
  sort: 'stars',
  order: 'desc',
})

const categories = ['LLM', 'RAG', 'Datasets', 'Agentic Frameworks']

const selectedRepository = computed(
  () => repositories.value.find((repository) => repository.id === selectedId.value) || repositories.value[0],
)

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
    selectedId.value = repositories.value[0]?.id || ''
    await loadDetail()
  } catch {
    repositories.value = fallbackRepositories
    selectedId.value = repositories.value[0]?.id || ''
    detail.value = null
  } finally {
    loading.value = false
  }
}

async function loadDetail() {
  if (!selectedId.value) return

  try {
    detail.value = await repositoryApi.detail(selectedId.value)
  } catch {
    detail.value = selectedRepository.value
  }
}

async function requestAnalysis() {
  if (!selectedId.value) return

  try {
    const data = await repositoryApi.analysis(selectedId.value)
    analysisState.value = data?.status || 'requested'
    await loadDetail()
  } catch {
    analysisState.value = 'unavailable'
  }
}

async function bookmark() {
  if (!selectedId.value || !isAuthenticated.value) return
  try {
    await repositoryApi.bookmark(selectedId.value)
  } catch {}
}

onMounted(loadRepositories)
</script>

<template>
  <PublicLayout>
    <main class="page-shell">
      <section class="page-hero">
        <div>
          <p class="section-kicker">Repository intelligence</p>
          <h1>Trending repositories, ranked with live signals</h1>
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

      <section class="trend-layout">
        <div class="trend-list">
          <div class="list-toolbar">
            <strong>Top movers</strong>
            <button class="mini-button" type="button" @click="loadRepositories">
              <RefreshCw :size="16" />
              Refresh
            </button>
          </div>

          <div class="repo-grid stacked">
            <button
              v-for="repository in repositories"
              :key="repository.id"
              class="repo-pick"
              :class="{ active: selectedId === repository.id }"
              type="button"
              @click="selectedId = repository.id; loadDetail()"
            >
              <RepositoryCard :repository="repository" compact />
            </button>
          </div>
        </div>

        <aside class="detail-panel">
          <div class="detail-top">
            <div>
              <p class="detail-eyebrow">{{ detail?.agentCategory || selectedRepository?.agentCategory || 'AI frontier' }}</p>
              <h2>{{ detail?.fullName || selectedRepository?.fullName }}</h2>
            </div>
            <div class="detail-actions">
              <button class="mini-button accent" type="button" @click="requestAnalysis">
                <Sparkles :size="16" />
                Analyze
              </button>
              <button class="mini-button" type="button" :disabled="!isAuthenticated" @click="bookmark">
                <Bookmark :size="16" />
                Bookmark
              </button>
            </div>
          </div>

          <p class="detail-summary">{{ detail?.description || selectedRepository?.description }}</p>

          <div class="metric-row">
            <div class="metric-card">
              <span>Stars</span>
              <strong>{{ detail?.stars || selectedRepository?.stars }}</strong>
            </div>
            <div class="metric-card">
              <span>Forks</span>
              <strong>{{ detail?.forks || selectedRepository?.forks }}</strong>
            </div>
            <div class="metric-card">
              <span>Agent Score</span>
              <strong>{{ detail?.agentScore || selectedRepository?.agentScore }}</strong>
            </div>
          </div>

          <div class="detail-copy">
            <h3>README Preview</h3>
            <p>{{ detail?.readmePreview || detail?.readmeSummary || selectedRepository?.readmeSummary }}</p>
          </div>

          <p class="analysis-state">Analysis status: {{ analysisState || detail?.analysisStatus || (selectedRepository?.hasAnalysis ? 'ready' : 'not requested') }}</p>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
