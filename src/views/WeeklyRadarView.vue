<script setup>
import { computed, onMounted, ref } from 'vue'
import { CalendarDays, ChartLine, Flame, GitBranch, Sparkles, TrendingUp } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, trendReportApi } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const report = ref(null)
const previousReports = ref([])
const loading = ref(true)
const error = ref('')

const content = computed(() => report.value?.content || {})
const repositories = computed(() => content.value.repositories || [])
const featuredRepositories = computed(() => {
  const byId = new Map(repositories.value.map((repository) => [repository.repository_id, repository]))
  return (content.value.featured_repositories || [])
    .map((featured) => ({ ...byId.get(featured.repository_id), reason: featured.reason }))
    .filter((repository) => repository.repository_id)
})
const chartSignals = computed(() => content.value.trend_signals || [])
const recommendations = computed(() => content.value.recommendations || [])
const reportTitle = computed(() => formatReportTitle(report.value, true))

const signalLabels = {
  '스타 수': 'Total Stars',
  '포크 수': 'Total Forks',
  '오픈 이슈 수': 'Open Issues',
  '최근 푸시 날짜': 'Last Push Date',
}

function signalLabel(label) {
  return signalLabels[label] || label
}

function signalValue(signal) {
  const value = Number(signal.value)
  if (signalLabel(signal.label) === 'Last Push Date' && /^\d{8}$/.test(String(signal.value))) {
    const date = String(signal.value)
    return `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
  }
  return Number.isFinite(value) ? value.toLocaleString() : signal.value
}

onMounted(async () => {
  if (!isAuthenticated.value) {
    loading.value = false
    return
  }

  try {
    const [latest, archive] = await Promise.all([
      trendReportApi.latest(),
      trendReportApi.list({ page: 0, size: 10 }),
    ])
    const reports = [latest, ...(archive || [])]
    const selectedReport = reports.find((item) => item.id === route.query.report) || latest
    report.value = selectedReport
    previousReports.value = reports
      .filter((item) => item.id !== selectedReport.id)
      .sort((left, right) => String(right.periodEnd).localeCompare(String(left.periodEnd)))
  } catch (requestError) {
    error.value = requestError.message || 'Weekly report를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
})

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`))
}

function formatReportTitle(targetReport, full = false) {
  if (!targetReport?.periodStart) return targetReport?.content?.title || targetReport?.title || ''
  const date = new Date(`${targetReport.periodStart}T00:00:00`)
  const prefix = `${date.getMonth() + 1}월 ${Math.ceil(date.getDate() / 7)}주차 주간`
  return full ? `${prefix} AI 오픈소스 트렌드 리포트` : `${prefix} 리포트`
}

function selectReport(selectedReport) {
  const currentReport = report.value
  report.value = selectedReport
  previousReports.value = [currentReport, ...previousReports.value]
    .filter((item) => item?.id !== selectedReport.id)
    .sort((left, right) => String(right.periodEnd).localeCompare(String(left.periodEnd)))
  router.push({
    path: '/weeklyreport',
    query: { report: selectedReport.id },
  })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <PublicLayout>
    <main class="report-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <Sparkles :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>Weekly report와 수집된 레포의 변화 신호를 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <article v-else-if="loading" class="report-article">
        <p>Generating the signal desk…</p>
      </article>

      <article v-else-if="error" class="report-article">
        <header class="report-header">
          <span class="report-badge">Weekly report</span>
          <h1>Weekly report is not ready yet</h1>
          <p>{{ error }}</p>
        </header>
      </article>

      <div v-else class="report-layout">
        <article class="report-article">
        <header class="report-header">
          <div class="report-meta-line">
            <span class="report-badge">Weekly report</span>
            <span>{{ formatDate(report.periodStart) }} – {{ formatDate(report.periodEnd) }}</span>
          </div>
          <h1>{{ reportTitle }}</h1>
          <div class="author-meta">
            <div class="author-avatar">AH</div>
            <div>
              <strong>AgentHub Intelligence</strong>
              <span>Evidence-first open-source signal desk</span>
            </div>
          </div>
        </header>

        <section class="intelligence-block">
          <div class="report-section-title">
            <Sparkles :size="24" />
            <h2>This week's signal</h2>
          </div>
          <p>{{ content.executive_summary }}</p>
          <div class="report-signal-row">
            <span v-for="signal in chartSignals.slice(0, 2)" :key="signal.label">
              <TrendingUp :size="17" /> {{ signalLabel(signal.label) }}: {{ signal.value }}
            </span>
          </div>
        </section>

        <section class="report-section">
          <div class="report-section-title">
            <Flame :size="24" />
            <h2>Repositories driving the shift</h2>
          </div>
          <div class="report-repo-grid">
            <RouterLink
              v-for="repository in featuredRepositories"
              :key="repository.repository_id"
              class="report-mini-card report-repository-link"
              :to="`/repositories/${repository.repository_id}`"
            >
              <div class="report-mini-head">
                <span class="repo-logo">{{ repository.full_name?.slice(0, 3) }}</span>
                <div>
                  <strong>{{ repository.full_name }}</strong>
                  <span>{{ repository.category || 'AI Agent' }}</span>
                </div>
              </div>
              <p>{{ repository.reason }}</p>
              <div class="report-stat-row">
                <span>{{ repository.language || 'Mixed' }}</span>
                <span>{{ Number(repository.stars || 0).toLocaleString() }} stars</span>
                <span>+{{ repository.star_delta || 0 }} this week</span>
              </div>
            </RouterLink>
          </div>
        </section>

        <section class="report-section split-report">
          <div class="signal-board-copy">
            <div class="report-section-title">
              <ChartLine :size="24" />
              <h2>Signal board</h2>
            </div>
            <p v-for="signal in chartSignals" :key="signal.label">
              <strong>{{ signalLabel(signal.label) }}</strong> — {{ signal.narrative }}
            </p>
          </div>
          <div class="report-metric-grid" aria-label="Weekly open-source AI signal metrics">
            <div v-for="signal in chartSignals" :key="signal.label" class="report-metric-card">
              <span>{{ signalLabel(signal.label) }}</span>
              <strong>{{ signalValue(signal) }}</strong>
            </div>
          </div>
        </section>

        <section class="report-section">
          <div class="report-section-title">
            <GitBranch :size="24" />
            <h2>What to inspect next</h2>
          </div>
          <div class="report-repo-grid">
            <article v-for="recommendation in recommendations" :key="recommendation" class="report-mini-card">
              <p>{{ recommendation }}</p>
            </article>
          </div>
        </section>

        <section v-if="content.limitations?.length" class="report-section">
          <div class="report-section-title">
            <CalendarDays :size="24" />
            <h2>Data notes</h2>
          </div>
          <p v-for="limitation in content.limitations" :key="limitation">{{ limitation }}</p>
        </section>

        </article>

        <aside class="report-sidebar" aria-label="Other weekly reports">
          <div class="report-sidebar-title">
            <CalendarDays :size="19" />
            <h2>Other reports</h2>
          </div>
          <div class="report-archive-list">
            <button
              v-for="previous in previousReports"
              :key="previous.id"
              class="report-archive-card"
              type="button"
              @click="selectReport(previous)"
            >
              <span>{{ formatDate(previous.periodStart) }} – {{ formatDate(previous.periodEnd) }}</span>
              <strong>{{ formatReportTitle(previous) }}</strong>
              <p>{{ previous.content?.executive_summary }}</p>
            </button>
            <p v-if="!previousReports.length" class="report-sidebar-empty">No other reports yet.</p>
          </div>
        </aside>
      </div>
    </main>
  </PublicLayout>
</template>
