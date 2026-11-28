<script setup>
import { Flame, Radar, Rocket, Search, Sparkles } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import RepositoryCard from '@/components/RepositoryCard.vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { sanitizeInsightText, textValue } from '@/lib/insightText'
import { repositoryApi, trendReportApi } from '@/lib/api'

const router = useRouter()
const query = ref('')
const repositories = ref([])
const weeklyReport = ref(null)
const loading = ref(false)
const error = ref('')

const weeklyTrending = computed(() =>
  [...repositories.value].sort((a, b) => Number(b.stars || 0) - Number(a.stars || 0)).slice(0, 2),
)
const explodingNow = computed(() => {
  const weeklyIds = new Set(weeklyTrending.value.map((repo) => repo.id))
  return [...repositories.value]
    .filter((repo) => !weeklyIds.has(repo.id))
    .sort((a, b) => risingScore(b) - risingScore(a))
    .slice(0, 3)
})
const reportContent = computed(() => weeklyReport.value?.content || {})
const reportRepositories = computed(() =>
  Array.isArray(reportContent.value.repositories) ? reportContent.value.repositories : [],
)
const trendSignals = computed(() =>
  Array.isArray(reportContent.value.trend_signals) ? reportContent.value.trend_signals : [],
)
const featuredReportRepositories = computed(() => {
  const featured = Array.isArray(reportContent.value.featured_repositories)
    ? reportContent.value.featured_repositories
    : []

  return featured
    .map((item) => {
      const repositoryId = stringValue(item?.repository_id || item?.repositoryId || item?.id)
      const source =
        reportRepositories.value.find(
          (repo) =>
            stringValue(repo.repository_id || repo.repositoryId || repo.id) === repositoryId,
        ) || item

      return {
        id: repositoryId,
        name:
          textValue(source.full_name || source.fullName || source.name) || 'AI agent repository',
        reason:
          textValue(item?.reason || source.summary || source.description) ||
          '주간 리포트에서 주목할 만한 변화로 선정됐습니다.',
      }
    })
    .filter((item) => item.id || item.name)
})
const insightBrief = computed(() => {
  return sanitizeInsightText(
    reportContent.value.executive_summary || reportContent.value.summary,
    '최신 weekly report가 생성되면 수집된 레포의 변화와 신호를 바탕으로 이번 주 흐름을 요약합니다.',
  )
})
const previewSignals = computed(() => {
  const signals = trendSignals.value.slice(0, 2).map((signal) => ({
    title: textValue(signal.title || signal.label || signal.name) || '주간 변화 신호',
    body:
      textValue(signal.summary || signal.description || signal.reason) ||
      '수집된 레포 지표를 기반으로 변화를 추적합니다.',
  }))

  if (signals.length) return signals

  return [
    {
      title: featuredReportRepositories.value[0]?.name || 'AI 도구 생태계',
      body:
        featuredReportRepositories.value[0]?.reason ||
        '프레임워크, 에이전트, RAG 도구의 최신 변화를 추적합니다.',
    },
    {
      title: '레포 변화 신호',
      body: '스타, 최근 업데이트, Agent Score를 함께 확인할 수 있습니다.',
    },
  ]
})
const topicButtons = computed(() => {
  const topics = repositories.value.flatMap((repo) => repo.topics || [])
  return [...new Set(['LLM', 'Agent Framework', 'RAG', ...topics])].slice(0, 4)
})

async function loadRepositories() {
  loading.value = true
  error.value = ''
  try {
    const data = await repositoryApi.list({
      sort: 'stars',
      order: 'desc',
      page: 1,
      limit: 100,
    })
    repositories.value = data?.items || []
  } catch (requestError) {
    repositories.value = []
    error.value = requestError.message || '레포지토리를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function loadWeeklyReport() {
  try {
    weeklyReport.value = await trendReportApi.latest()
  } catch {
    weeklyReport.value = null
  }
}

function stringValue(value) {
  return value == null ? '' : String(value)
}

function formatNumber(value = 0) {
  const number = Number(value || 0)
  if (number >= 1000) return `${(number / 1000).toFixed(number >= 10000 ? 0 : 1)}k`
  return number.toLocaleString()
}

function risingScore(repository) {
  return (
    freshnessScore(repository.pushedAt) +
    Number(repository.agentScore || 0) +
    Math.log10(Number(repository.stars || 0) + 1) * 8 +
    topicFitScore(repository)
  )
}

function freshnessScore(value) {
  if (!value) return 0
  const pushedAt = new Date(value).getTime()
  if (Number.isNaN(pushedAt)) return 0
  const days = (Date.now() - pushedAt) / (1000 * 60 * 60 * 24)
  if (days <= 7) return 35
  if (days <= 30) return 25
  if (days <= 90) return 14
  if (days <= 180) return 7
  return 0
}

function topicFitScore(repository) {
  const target =
    `${repository.agentCategory || ''} ${(repository.topics || []).join(' ')} ${repository.description || ''}`.toLowerCase()
  const keywords = ['agent', 'mcp', 'llm', 'rag', 'browser', 'coding', 'workflow', 'tool']
  return keywords.filter((keyword) => target.includes(keyword)).length * 3
}

function formatRecentUpdate(value) {
  if (!value) return '업데이트 정보 없음'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '업데이트 정보 없음'
  return `최근 업데이트 ${date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}`
}

function search() {
  const keyword = query.value.trim()
  router.push({
    path: '/search',
    query: keyword ? { q: keyword, page: '1' } : { page: '1' },
  })
}

function openTopic(keyword) {
  router.push({
    path: '/search',
    query: { q: keyword, page: '1' },
  })
}

onMounted(() => {
  loadRepositories()
  loadWeeklyReport()
})
</script>

<template>
  <PublicLayout>
    <main class="home-main">
      <section class="hero-section">
        <h1>
          <span>빠르게 성장하는</span>
          <span>AI agent를 발견하세요</span>
        </h1>
        <p>
          오픈소스 AI 생태계의 흐름을 실시간으로 분석하고, 주목받는 모델·프레임워크·데이터셋을
          한눈에 확인하세요.
        </p>

        <form class="command-search" @submit.prevent="search">
          <Search :size="24" />
          <input v-model="query" type="search" placeholder="레포, 사용자, 토픽 검색..." />
          <kbd>Enter</kbd>
        </form>

        <div class="popular-topics" aria-label="인기 토픽">
          <span>인기 토픽:</span>
          <button
            v-for="topic in topicButtons"
            :key="topic"
            type="button"
            @click="openTopic(topic)"
          >
            {{ topic }}
          </button>
        </div>
      </section>

      <section class="content-grid">
        <div class="main-column">
          <div class="section-title">
            <h2><Flame :size="26" /> 주간 트렌딩</h2>
            <RouterLink to="/trending?page=1">전체 보기 →</RouterLink>
          </div>

          <section v-if="loading" class="empty-state">
            <h2>레포지토리를 불러오는 중입니다.</h2>
          </section>

          <section v-else-if="error" class="empty-state">
            <h2>레포지토리를 불러오지 못했습니다</h2>
            <p>{{ error }}</p>
          </section>

          <section v-else-if="!weeklyTrending.length" class="empty-state">
            <h2>수집된 레포가 아직 없습니다</h2>
            <p>백엔드 수집이 완료되면 이 영역에 레포가 표시됩니다.</p>
          </section>

          <div v-else class="repo-grid">
            <RepositoryCard v-for="repo in weeklyTrending" :key="repo.id" :repository="repo" />
          </div>

          <div class="section-title lower">
            <h2><Rocket :size="26" /> 빠르게 떠오르는 레포</h2>
          </div>

          <div v-if="explodingNow.length" class="ranking-list">
            <RouterLink
              v-for="(repo, index) in explodingNow"
              :key="repo.id"
              class="ranking-row"
              :to="`/repositories/${repo.id}`"
            >
              <span class="rank">{{ index + 1 }}</span>
              <div>
                <strong>{{ repo.name }}</strong>
                <p>{{ repo.readmeSummary || repo.description }}</p>
                <div class="rising-meta">
                  <span>{{ formatRecentUpdate(repo.pushedAt) }}</span>
                  <span>Score {{ repo.agentScore || 0 }}</span>
                  <span>Stars {{ formatNumber(repo.stars) }}</span>
                </div>
              </div>
              <span class="velocity-number">{{
                repo.topics?.[0] || repo.agentCategory || 'AI agent'
              }}</span>
            </RouterLink>
          </div>
        </div>

        <aside class="insight-column">
          <article class="brief-card">
            <div class="brief-title">
              <Sparkles :size="22" />
              <strong>인사이트 브리프</strong>
            </div>
            <p>{{ insightBrief }}</p>
          </article>

          <article class="brief-card">
            <h2><Radar :size="22" /> 주간 미리보기</h2>
            <div v-for="signal in previewSignals" :key="signal.title" class="radar-item">
              <strong>{{ signal.title }}</strong>
              <span>{{ signal.body }}</span>
            </div>
            <RouterLink class="wide-link" to="/weeklyreport">주간 리포트 보기</RouterLink>
          </article>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
