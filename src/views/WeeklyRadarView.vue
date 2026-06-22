<script setup>
import { computed, onMounted, ref } from 'vue'
import { CalendarDays, ChartLine, Flame, GitBranch, Sparkles, TrendingUp } from '@lucide/vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { trendReportApi } from '@/lib/api'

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

onMounted(async () => {
  try {
    const [latest, archive] = await Promise.all([
      trendReportApi.latest(),
      trendReportApi.list({ page: 0, size: 4 }),
    ])
    report.value = latest
    previousReports.value = (archive || []).filter((item) => item.id !== latest.id)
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
</script>

<template>
  <PublicLayout>
    <main class="report-shell">
      <article v-if="loading" class="report-article">
        <p>Generating the signal desk…</p>
      </article>

      <article v-else-if="error" class="report-article">
        <header class="report-header">
          <span class="report-badge">Weekly Radar</span>
          <h1>Weekly report is not ready yet</h1>
          <p>{{ error }}</p>
        </header>
      </article>

      <article v-else class="report-article">
        <header class="report-header">
          <div class="report-meta-line">
            <span class="report-badge">Weekly Radar</span>
            <span>{{ formatDate(report.periodStart) }} – {{ formatDate(report.periodEnd) }}</span>
          </div>
          <h1>{{ content.title || report.title }}</h1>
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
              <TrendingUp :size="17" /> {{ signal.label }}: {{ signal.value }}
            </span>
          </div>
        </section>

        <section class="report-section">
          <div class="report-section-title">
            <Flame :size="24" />
            <h2>Repositories driving the shift</h2>
          </div>
          <div class="report-repo-grid">
            <article v-for="repository in featuredRepositories" :key="repository.repository_id" class="report-mini-card">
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
            </article>
          </div>
        </section>

        <section class="report-section split-report">
          <div>
            <div class="report-section-title">
              <ChartLine :size="24" />
              <h2>Signal board</h2>
            </div>
            <p v-for="signal in chartSignals" :key="signal.label">
              <strong>{{ signal.label }}</strong> — {{ signal.narrative }}
            </p>
          </div>
          <div class="report-chart" aria-label="Weekly open-source AI signal chart">
            <div v-for="signal in chartSignals" :key="signal.label" class="report-bar-wrap">
              <div class="report-bar" :style="{ height: `${Math.min(Math.abs(signal.value), 100)}%` }"></div>
              <span>{{ signal.label }}</span>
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

        <section v-if="previousReports.length" class="report-section">
          <div class="report-section-title">
            <CalendarDays :size="24" />
            <h2>Previous reports</h2>
          </div>
          <div class="report-archive-list">
            <article v-for="previous in previousReports" :key="previous.id" class="report-archive-card">
              <span>{{ formatDate(previous.periodEnd) }}</span>
              <strong>{{ previous.title }}</strong>
              <p>{{ previous.content?.executive_summary }}</p>
            </article>
          </div>
        </section>
      </article>
    </main>
  </PublicLayout>
</template>
