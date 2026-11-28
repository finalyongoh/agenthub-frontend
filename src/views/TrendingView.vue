<script setup>
import {
  ArrowUpDown,
  CalendarDays,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingUp,
} from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, repositoryApi, trendReportApi } from '@/lib/api'
import { sanitizeInsightText } from '@/lib/insightText'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const repositories = ref([])
const latestReport = ref(null)
const totalRepositories = ref(0)
const currentPage = ref(1)
const pageSize = ref(15)
const apiError = ref('')
const filters = reactive({
  category: '',
  language: '',
  sort: 'stars',
  order: 'desc',
})

const categories = [
  { label: 'MCP', value: 'mcp' },
  { label: 'Multi-agent', value: 'multi-agent' },
  { label: 'Coding agent', value: 'coding-agent' },
  { label: 'Browser agent', value: 'browser-agent' },
  { label: 'RAG agent', value: 'rag-agent' },
  { label: 'Tool use', value: 'tool-use' },
  { label: 'Agent framework', value: 'agent-framework' },
  { label: 'Workflow agent', value: 'workflow-agent' },
]
const popularTopics = categories.slice(0, 6)
const sortOptions = [
  { label: 'Score 높은 순', sort: 'score', order: 'desc' },
  { label: '최근 변경순', sort: 'updated', order: 'desc' },
  { label: '최근 수집순', sort: 'fetched', order: 'desc' },
  { label: 'Stars 많은 순', sort: 'stars', order: 'desc' },
  { label: 'Stars 적은 순', sort: 'stars', order: 'asc' },
]

const feedRepositories = computed(() => {
  const direction = filters.order === 'asc' ? 1 : -1
  return [...repositories.value].sort((left, right) => compareRepositories(left, right) * direction)
})
const weeklyInsightTitle = computed(
  () => latestReport.value?.content?.title || latestReport.value?.title || '이번 주 인사이트',
)
const weeklyInsightBody = computed(() =>
  sanitizeInsightText(
    latestReport.value?.content?.executive_summary,
    '최신 weekly report가 생성되면 이번 주 레포 변화와 주목할 흐름을 이곳에서 바로 확인할 수 있습니다.',
  ),
)
const totalPages = computed(() => Math.max(1, Math.ceil(totalRepositories.value / pageSize.value)))
const canGoPrevious = computed(() => currentPage.value > 1 && !loading.value)
const canGoNext = computed(() => currentPage.value < totalPages.value && !loading.value)
const sortSelection = computed({
  get() {
    return `${filters.sort}:${filters.order}`
  },
  set(value) {
    const [sort, order] = String(value).split(':')
    filters.sort = sort || 'stars'
    filters.order = order || 'desc'
  },
})

function formatNumber(value) {
  if (!value) return '0'
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
  return String(value)
}

function weeklyVelocity(repository) {
  return Math.max(120, Math.round((repository.agentScore || 70) * 13))
}

function compareRepositories(left, right) {
  if (filters.sort === 'score') {
    return Number(left.agentScore || 0) - Number(right.agentScore || 0)
  }
  if (filters.sort === 'updated') {
    return new Date(left.pushedAt || 0).getTime() - new Date(right.pushedAt || 0).getTime()
  }
  if (filters.sort === 'fetched') {
    return (
      new Date(left.lastFetchedAt || 0).getTime() - new Date(right.lastFetchedAt || 0).getTime()
    )
  }
  return Number(left.stars || 0) - Number(right.stars || 0)
}

function normalizeRepository(repository) {
  const [ownerFromFullName, nameFromFullName] = String(repository.fullName || '').split('/')
  const topics = Array.isArray(repository.topics)
    ? repository.topics
    : String(repository.topics || '')
        .split(',')
        .map((topic) => topic.trim())
        .filter(Boolean)

  return {
    ...repository,
    id: repository.id,
    owner: repository.owner || ownerFromFullName || 'unknown',
    name: repository.name || nameFromFullName || repository.fullName || 'repository',
    fullName:
      repository.fullName ||
      `${repository.owner || ownerFromFullName}/${repository.name || nameFromFullName}`,
    description: repository.description || repository.readmeSummary || '레포 설명이 아직 없습니다.',
    descriptionKo: repository.descriptionKo || '',
    language: repository.language || '',
    topics,
    stars: Number(repository.stars || 0),
    forks: Number(repository.forks || 0),
    agentScore: Number(repository.agentScore || 0),
    agentCategory: repository.agentCategory || 'unknown-agent',
  }
}

async function loadRepositories(page = currentPage.value) {
  loading.value = true
  apiError.value = ''
  try {
    const data = await repositoryApi.list({
      q: typeof route.query.q === 'string' ? route.query.q : '',
      category: filters.category,
      language: filters.language,
      sort: filters.sort,
      order: filters.order,
      page,
      limit: pageSize.value,
    })
    repositories.value = Array.isArray(data?.items) ? data.items.map(normalizeRepository) : []
    totalRepositories.value = Number(data?.total || repositories.value.length)
    currentPage.value = Number(data?.page || page)
    pageSize.value = Number(data?.limit || pageSize.value)
  } catch (error) {
    apiError.value = error?.message || '레포지토리를 불러오지 못했습니다.'
    repositories.value = []
    totalRepositories.value = 0
  } finally {
    loading.value = false
  }
}

function selectTopic(value) {
  filters.category = value
  resetAndLoad()
}

async function loadLatestReport() {
  try {
    latestReport.value = await trendReportApi.latest()
  } catch {
    latestReport.value = null
  }
}

function syncFromRoute() {
  currentPage.value = Math.max(1, Number(route.query.page || 1))
  filters.category = typeof route.query.category === 'string' ? route.query.category : ''
  filters.language = typeof route.query.language === 'string' ? route.query.language : ''
  filters.sort = typeof route.query.sort === 'string' ? route.query.sort : 'stars'
  filters.order = typeof route.query.order === 'string' ? route.query.order : 'desc'
}

function updateRoute(page = 1) {
  router.push({
    path: '/trending',
    query: {
      q: typeof route.query.q === 'string' && route.query.q ? route.query.q : undefined,
      category: filters.category || undefined,
      language: filters.language || undefined,
      sort: filters.sort !== 'stars' || filters.order !== 'desc' ? filters.sort : undefined,
      order: filters.order !== 'desc' ? filters.order : undefined,
      page: String(page),
    },
  })
}

function resetAndLoad() {
  updateRoute(1)
}

function goToPage(page) {
  if (page < 1 || page > totalPages.value || loading.value) return
  updateRoute(page)
}

watch(
  () => route.query,
  () => {
    syncFromRoute()
    if (isAuthenticated.value) {
      loadRepositories(currentPage.value)
    }
  },
)

onMounted(() => {
  syncFromRoute()
  if (isAuthenticated.value) {
    loadLatestReport()
  }
  if (!route.query.page) {
    updateRoute(currentPage.value)
    return
  }
  if (isAuthenticated.value) {
    loadRepositories(currentPage.value)
  }
})
</script>

<template>
  <PublicLayout>
    <main class="page-shell explore-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <Sparkles :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>Trending 저장소와 분석 정보를 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <section v-else class="explore-layout">
        <div class="explore-feed">
          <article class="topic-card">
            <div>
              <p class="trend-card-label">이번 주 인사이트</p>
              <h2>{{ weeklyInsightTitle }}</h2>
              <p>{{ weeklyInsightBody }}</p>
            </div>
            <RouterLink class="topic-link" to="/weeklyreport">
              Weekly report 보기
              <ChevronRight :size="18" />
            </RouterLink>
          </article>

          <article v-if="!loading && !repositories.length" class="empty-state">
            <h2>수집된 레포가 아직 없습니다</h2>
            <p>수집된 레포가 아직 없습니다.</p>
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
                <p>{{ repository.descriptionKo || repository.description }}</p>
                <div class="tag-row">
                  <span v-if="repository.language" class="tag">{{ repository.language }}</span>
                  <span v-for="topic in repository.topics?.slice(0, 4)" :key="topic" class="tag">{{
                    topic
                  }}</span>
                </div>
                <div class="explore-repo-footer">
                  <span><CalendarDays :size="15" /> 이번 주 업데이트</span>
                  <span class="score-meta">Score {{ repository.agentScore }}</span>
                  <span><TrendingUp :size="15" /> 이번 주 +{{ weeklyVelocity(repository) }}</span>
                </div>
              </div>
            </RouterLink>
          </div>

          <nav
            v-if="totalRepositories > pageSize"
            class="pagination-bar"
            aria-label="Repository pages"
          >
            <button
              class="mini-button"
              type="button"
              :disabled="!canGoPrevious"
              @click="goToPage(currentPage - 1)"
            >
              Previous
            </button>
            <span>{{ currentPage }} / {{ totalPages }}</span>
            <button
              class="mini-button"
              type="button"
              :disabled="!canGoNext"
              @click="goToPage(currentPage + 1)"
            >
              Next
            </button>
          </nav>
        </div>

        <aside class="explore-sidebar">
          <div class="filter-bar compact-filter sidebar-filter">
            <div class="filter-section filter-section-main">
              <div class="filter-title">
                <SlidersHorizontal :size="18" />
                <span>Filters</span>
              </div>
              <select v-model="filters.category" @change="resetAndLoad">
                <option value="">All categories</option>
                <option
                  v-for="category in categories"
                  :key="category.value"
                  :value="category.value"
                >
                  {{ category.label }}
                </option>
              </select>
              <select v-model="filters.language" @change="resetAndLoad">
                <option value="">All languages</option>
                <option value="Python">Python</option>
                <option value="Rust">Rust</option>
                <option value="TypeScript">TypeScript</option>
              </select>
            </div>
            <label class="filter-section sort-field">
              <span class="filter-title">
                <ArrowUpDown :size="18" />
                <span>Sort</span>
              </span>
              <select v-model="sortSelection" class="sort-select" @change="resetAndLoad">
                <option
                  v-for="option in sortOptions"
                  :key="`${option.sort}:${option.order}`"
                  :value="`${option.sort}:${option.order}`"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>
          </div>

          <section class="brief-card">
            <h2>Popular topics</h2>
            <div class="topic-pill-list">
              <button
                v-for="topic in popularTopics"
                :key="topic.value"
                class="tag"
                type="button"
                @click="selectTopic(topic.value)"
              >
                {{ topic.label }}
              </button>
            </div>
          </section>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
