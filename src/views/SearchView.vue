<script setup>
import {
  Image as ImageIcon,
  MessageSquare,
  Search,
  SlidersHorizontal,
  Star,
  TrendingUp,
} from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ScoreHelp from '@/components/ScoreHelp.vue'
import { communityApi, isAuthenticated, repositoryApi } from '@/lib/api'

const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const error = ref('')
const repositories = ref([])
const total = ref(0)
const posts = ref([])
const page = ref(1)
const keyword = ref('')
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

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const hasKeyword = computed(() => keyword.value.trim().length > 0)
const matchingPosts = computed(() =>
  posts.value.filter((post) => matchesPostKeyword(post, keyword.value)),
)
const totalResultCount = computed(() => total.value + matchingPosts.value.length)
const hasAnyResult = computed(() => repositories.value.length > 0 || matchingPosts.value.length > 0)
const resultTitle = computed(() => {
  if (!hasKeyword.value) return '레포 검색'
  return `"${keyword.value.trim()}" 검색 결과`
})

function matchesKeyword(repository, value) {
  const normalizedKeyword = value.trim().toLowerCase()
  if (!normalizedKeyword) return true

  return [
    repository.fullName,
    repository.owner,
    repository.name,
    repository.description,
    repository.descriptionKo,
    repository.readmeSummary,
    repository.language,
    repository.agentCategory,
    ...(repository.topics || []),
  ]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase().includes(normalizedKeyword))
}

function matchesPostKeyword(post, value) {
  const normalizedKeyword = value.trim().toLowerCase()
  if (!normalizedKeyword) return true

  return [post.title, post.body, post.status, post.createdAt]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase().includes(normalizedKeyword))
}

function formatNumber(value) {
  if (!value) return '0'
  return new Intl.NumberFormat('en', { notation: value >= 1000 ? 'compact' : 'standard' }).format(
    value,
  )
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
    agentScore: Number(repository.agentScore || 0),
    agentCategory: repository.agentCategory || 'unknown-agent',
  }
}

function syncFromRoute() {
  keyword.value = typeof route.query.q === 'string' ? route.query.q : ''
  filters.category = typeof route.query.category === 'string' ? route.query.category : ''
  filters.language = typeof route.query.language === 'string' ? route.query.language : ''
  filters.sort = typeof route.query.sort === 'string' ? route.query.sort : 'stars'
  filters.order = typeof route.query.order === 'string' ? route.query.order : 'desc'
  page.value = Number(route.query.page || 1)
}

function updateRoute(nextPage = 1) {
  const query = {
    q: keyword.value.trim() || undefined,
    category: filters.category || undefined,
    language: filters.language || undefined,
    sort: filters.sort !== 'stars' ? filters.sort : undefined,
    order: filters.order !== 'desc' ? filters.order : undefined,
    page: String(nextPage),
  }
  router.push({ path: '/search', query })
}

async function loadResults() {
  if (!isAuthenticated.value) return

  loading.value = true
  error.value = ''
  try {
    const [data, postData] = await Promise.all([
      repositoryApi.list({
        q: keyword.value,
        category: filters.category,
        language: filters.language,
        sort: filters.sort,
        order: filters.order,
        page: page.value,
        limit: PAGE_SIZE,
      }),
      communityApi.listPosts(),
    ])
    const normalizedRepositories = Array.isArray(data?.items)
      ? data.items.map(normalizeRepository)
      : []
    const visibleRepositories = normalizedRepositories.filter((repository) =>
      matchesKeyword(repository, keyword.value),
    )
    repositories.value = visibleRepositories
    posts.value = Array.isArray(postData) ? postData : []
    total.value =
      hasKeyword.value && visibleRepositories.length !== normalizedRepositories.length
        ? visibleRepositories.length
        : Number(data?.total || visibleRepositories.length)
    page.value = Number(data?.page || page.value)
  } catch (requestError) {
    repositories.value = []
    posts.value = []
    total.value = 0
    error.value = requestError?.message || '검색 결과를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

function submitSearch() {
  updateRoute(1)
}

function applyFilters() {
  updateRoute(1)
}

function goToPage(nextPage) {
  if (nextPage < 1 || nextPage > totalPages.value || loading.value) return
  updateRoute(nextPage)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(
  () => route.query,
  () => {
    syncFromRoute()
    loadResults()
  },
)

onMounted(() => {
  syncFromRoute()
  if (!route.query.page) {
    updateRoute(page.value)
    return
  }
  loadResults()
})
</script>

<template>
  <PublicLayout>
    <main class="page-shell search-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <Search :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>저장소 검색 결과를 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <template v-else>
        <section class="search-hero">
          <div>
            <span class="eyebrow">레포 검색</span>
            <h1>{{ resultTitle }}</h1>
            <p>
              저장소 이름, 설명, README 요약, 토픽, 언어를 기준으로 AgentHub에 수집된 레포를 찾아볼
              수 있습니다.
            </p>
          </div>
          <form class="search-page-form" @submit.prevent="submitSearch">
            <Search :size="20" />
            <input
              v-model="keyword"
              type="search"
              placeholder="레포 검색..."
              aria-label="레포 검색"
            />
            <button class="mini-button accent" type="submit">검색</button>
          </form>
        </section>

        <section class="search-layout">
          <aside class="search-filter-panel">
            <div class="filter-title">
              <SlidersHorizontal :size="18" />
              <span>필터</span>
            </div>
            <label>
              카테고리
              <select v-model="filters.category" @change="applyFilters">
                <option value="">전체 카테고리</option>
                <option
                  v-for="category in categories"
                  :key="category.value"
                  :value="category.value"
                >
                  {{ category.label }}
                </option>
              </select>
            </label>
            <label>
              언어
              <select v-model="filters.language" @change="applyFilters">
                <option value="">전체 언어</option>
                <option value="Python">Python</option>
                <option value="Rust">Rust</option>
                <option value="TypeScript">TypeScript</option>
              </select>
            </label>
            <label>
              정렬
              <select v-model="filters.sort" @change="applyFilters">
                <option value="stars">스타 많은 순</option>
                <option value="score">Agent Score 높은 순</option>
                <option value="updated">최근 변경순</option>
                <option value="fetched">최근 수집순</option>
              </select>
            </label>
          </aside>

          <section class="search-results">
            <div class="search-results-heading">
              <div>
                <h2>{{ loading ? '검색 중...' : `${formatNumber(totalResultCount)}개 결과` }}</h2>
                <p v-if="hasKeyword">검색어: {{ keyword.trim() }}</p>
                <p v-else>검색어를 입력하면 더 좁혀서 볼 수 있습니다.</p>
              </div>
            </div>

            <p v-if="error" class="inline-error" role="alert">{{ error }}</p>

            <article v-if="loading" class="empty-state" aria-live="polite">
              <h2>레포를 검색하고 있습니다...</h2>
            </article>

            <article v-else-if="!hasAnyResult" class="empty-state">
              <Search :size="32" />
              <h2>검색 결과가 없습니다</h2>
              <p>다른 저장소 이름, 게시글 제목, 언어, 토픽으로 다시 검색해보세요.</p>
            </article>

            <template v-else>
              <section class="search-result-section">
                <div class="search-section-heading">
                  <h3>레포</h3>
                  <span>{{ formatNumber(total) }}개 결과</span>
                </div>
                <article v-if="!repositories.length" class="search-section-empty">
                  매칭되는 레포가 없습니다.
                </article>
                <div v-else class="search-result-list">
                  <RouterLink
                    v-for="repository in repositories"
                    :key="repository.id"
                    class="search-result-card"
                    :to="`/repositories/${repository.id}`"
                  >
                    <div class="repo-logo">{{ repository.owner?.slice(0, 3) || 'org' }}</div>
                    <div class="search-result-body">
                      <div class="search-result-title">
                        <h3>{{ repository.fullName }}</h3>
                        <span><Star :size="15" /> {{ formatNumber(repository.stars) }}</span>
                      </div>
                      <p>{{ repository.descriptionKo || repository.description }}</p>
                      <div class="tag-row">
                        <span v-if="repository.language" class="tag">{{
                          repository.language
                        }}</span>
                        <span v-if="repository.agentCategory" class="tag">{{
                          repository.agentCategory
                        }}</span>
                        <span
                          v-for="topic in repository.topics?.slice(0, 3)"
                          :key="topic"
                          class="tag"
                          >{{ topic }}</span
                        >
                      </div>
                      <span class="velocity">
                        <TrendingUp :size="14" />
                        Agent Score {{ repository.agentScore }}
                        <ScoreHelp />
                      </span>
                    </div>
                  </RouterLink>
                </div>
              </section>

              <section class="search-result-section">
                <div class="search-section-heading">
                  <h3>커뮤니티 게시글</h3>
                  <span>{{ formatNumber(matchingPosts.length) }}개 결과</span>
                </div>
                <article v-if="!matchingPosts.length" class="search-section-empty">
                  매칭되는 게시글이 없습니다.
                </article>
                <div v-else class="search-post-list">
                  <RouterLink
                    v-for="post in matchingPosts"
                    :key="post.id"
                    class="search-post-card"
                    :to="`/community/${post.id}`"
                  >
                    <div class="search-post-icon">
                      <MessageSquare :size="18" />
                    </div>
                    <div class="search-result-body">
                      <div class="search-result-title">
                        <h3>{{ post.title }}</h3>
                        <span v-if="post.hasImage"><ImageIcon :size="15" /> 이미지</span>
                      </div>
                      <p>{{ post.body }}</p>
                      <span class="community-post-meta">
                        일반 · {{ post.status }} · {{ post.createdAt?.slice(0, 10) || '오늘' }}
                      </span>
                    </div>
                  </RouterLink>
                </div>
              </section>

              <nav v-if="totalPages > 1" class="pagination-bar" aria-label="Search result pages">
                <button
                  class="mini-button"
                  type="button"
                  :disabled="page === 1 || loading"
                  @click="goToPage(page - 1)"
                >
                  이전
                </button>
                <span>{{ page }} / {{ totalPages }}</span>
                <button
                  class="mini-button"
                  type="button"
                  :disabled="page === totalPages || loading"
                  @click="goToPage(page + 1)"
                >
                  다음
                </button>
              </nav>
            </template>
          </section>
        </section>
      </template>
    </main>
  </PublicLayout>
</template>
