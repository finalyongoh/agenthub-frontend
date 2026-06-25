<script setup>
import { ArrowLeft, Bookmark, ExternalLink, GitBranch, MessageSquare, Sparkles, Star, TrendingUp } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ReportButton from '@/components/ReportButton.vue'
import ScoreHelp from '@/components/ScoreHelp.vue'
import { isAuthenticated, repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const route = useRoute()
const detail = ref(null)
const loading = ref(false)
const analysis = ref(null)
const analysisState = ref('')
const analysisError = ref('')
const analysisPolling = ref(false)
let analysisPollTimer = null
const bookmarked = ref(false)
const bookmarkLoading = ref(false)
const bookmarkError = ref('')
const showOriginalDescription = ref(false)

const repositoryId = computed(() => route.params.id)
const fallbackRepository = computed(() => fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)))
const repository = computed(() => detail.value || fallbackRepository.value || fallbackRepositories[0])
const readmePreviewParagraphs = computed(() => {
  const source = repository.value?.readmeSummary || repository.value?.readmePreview || ''
  return formatReadmePreview(source)
})
const aboutDescription = computed(() => {
  if (showOriginalDescription.value) return repository.value?.description || repository.value?.descriptionKo || ''
  return repository.value?.descriptionKo || repository.value?.description || ''
})
const currentAnalysisStatus = computed(() => {
  if (loading.value) return '로딩 중'
  return analysisState.value || analysis.value?.status || repository.value?.analysisStatus || (repository.value?.hasAnalysis ? '준비됨' : '요청 전')
})
const analysisStatusLabel = computed(() => formatAnalysisStatus(currentAnalysisStatus.value))
const parsedAnalysisResult = computed(() => {
  if (!analysis.value?.resultJson) return null
  try {
    const parsed = JSON.parse(analysis.value.resultJson)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
})
const analysisSummary = computed(() => {
  const result = parsedAnalysisResult.value
  if (!result) return ''
  return result.summary || result.analysis_summary || result.readme_summary || result.report?.summary || ''
})
const analysisReportTitle = computed(() => {
  const result = parsedAnalysisResult.value
  return (
    analysis.value?.reportTitle ||
    analysis.value?.report_title ||
    result?.analysis_report?.title ||
    result?.report?.title ||
    'Analysis report'
  )
})
const analysisReportBody = computed(() => {
  const result = parsedAnalysisResult.value
  return (
    analysis.value?.reportBodyMarkdown ||
    analysis.value?.report_body_markdown ||
    result?.analysis_report?.body_markdown ||
    result?.analysis_report?.bodyMarkdown ||
    result?.report?.body_markdown ||
    result?.report?.bodyMarkdown ||
    ''
  )
})
const analysisReportText = computed(() => decodeHtmlEntities(String(analysisReportBody.value || '')).trim())
const canToggleOriginalDescription = computed(() =>
  Boolean(repository.value?.descriptionKo && repository.value?.description && repository.value.descriptionKo !== repository.value.description),
)

function formatNumber(value) {
  if (!value) return '0'
  return Number(value).toLocaleString()
}

function formatReadmePreview(source) {
  if (!source) return []

  const withoutCodeBlocks = decodeHtmlEntities(String(source)).replace(/```[\s\S]*?```/g, ' ')
  const cleanedLines = withoutCodeBlocks
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/!\[[^\]]*]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, '')
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/\*\*|__|~~|>|<\/?[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((line) => line && !/^\|?[\s:-]+\|?$/.test(line) && !isReadmeNoise(line))

  const paragraphs = []
  for (const line of cleanedLines) {
    if (paragraphs.join(' ').length > 900 || paragraphs.length >= 4) break
    paragraphs.push(line)
  }

  return paragraphs
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function formatAnalysisStatus(status) {
  const normalized = String(status || '').toUpperCase()
  if (['COMPLETED', 'COMPLETED_WITH_LIMITATIONS'].includes(normalized)) return '분석 완료'
  if (['PROCESSING', 'RUNNING', 'IN_PROGRESS'].includes(normalized)) return '분석 중'
  if (['PENDING', 'QUEUED', 'REQUESTED'].includes(normalized)) return '분석 대기 중'
  if (normalized === 'FAILED') return '분석 실패'
  if (normalized === 'UNAVAILABLE') return '확인 불가'
  return status || '요청 전'
}

function isReadmeNoise(line) {
  const lower = line.toLowerCase()
  const navigationWordCount = ['english', 'documentation', 'docs', 'blog', 'paper', 'twitter', 'slack', 'discord', 'forum'].filter((token) =>
    lower.includes(token),
  ).length
  const languageWordCount = [
    'english',
    'español',
    'espanol',
    'hindi',
    'deutsch',
    'français',
    'francais',
    'português',
    'portugues',
    'italiano',
    'polski',
    'nederlands',
    'bahasa',
    'русский',
    '中文',
    '简体中文',
    '繁體中文',
    '한국어',
    '日本語',
    'العربية',
    'türkçe',
  ].filter((token) => lower.includes(token)).length
  return (
    line.length < 3 ||
    lower.includes('shields.io') ||
    lower.includes('badge') ||
    lower.includes('github.com') ||
    languageWordCount >= 2 ||
    navigationWordCount >= 3 ||
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    /^[\p{P}\s]+$/u.test(line)
  )
}

async function loadDetail({ refreshAnalysis = true } = {}) {
  loading.value = true
  analysisState.value = ''
  analysisError.value = ''
  try {
    detail.value = await repositoryApi.detail(repositoryId.value)
    hydrateAnalysisFromRepository()
    if (refreshAnalysis) {
      await loadAnalysisStatus({ silent: true })
    }
  } catch {
    detail.value = fallbackRepository.value || fallbackRepositories[0]
    hydrateAnalysisFromRepository()
  } finally {
    loading.value = false
  }

  await loadBookmarkStatus()
}

async function loadBookmarkStatus() {
  bookmarked.value = false
  bookmarkError.value = ''
  if (!isAuthenticated.value || !repository.value?.id) return

  try {
    const data = await repositoryApi.bookmarkStatus(repository.value.id)
    bookmarked.value = Boolean(data?.bookmarked)
  } catch (requestError) {
    bookmarkError.value = requestError.message || 'Could not load bookmark status.'
  }
}

async function requestAnalysis() {
  if (!repository.value?.id) return

  console.log('🚀 분석 요청 시작:', repository.value.id)
  analysisError.value = ''
  try {
    const data = await repositoryApi.analysis(repository.value.id)
    console.log('✅ 분석 요청 성공:', data)
    analysis.value = data
    analysisState.value = data?.status || 'requested'
    if (isActiveAnalysisStatus(data?.status)) {
      startAnalysisPolling()
    } else {
      await refreshDetailAfterAnalysis(data)
    }
  } catch (requestError) {
    console.error('❌ 분석 요청 실패:', requestError)
    analysisState.value = 'unavailable'
    analysisError.value = requestError.message || '분석을 요청하지 못했습니다.'
  }
}

function hydrateAnalysisFromRepository() {
  if (!repository.value?.analysisId) {
    analysis.value = null
    return
  }

  analysis.value = {
    analysisId: repository.value.analysisId,
    repositoryId: repository.value.id,
    status: repository.value.analysisStatus,
  }
  if (isActiveAnalysisStatus(repository.value.analysisStatus)) {
    startAnalysisPolling()
  } else {
    stopAnalysisPolling()
  }
}

async function loadAnalysisStatus({ silent = false } = {}) {
  if (!repository.value?.id) return

  try {
    const wasActive = isActiveAnalysisStatus(analysisState.value || analysis.value?.status)
    const data = await repositoryApi.analysisStatus(repository.value.id)
    analysis.value = data
    analysisState.value = data?.status || ''
    analysisError.value = ''
    if (!isActiveAnalysisStatus(data?.status)) {
      stopAnalysisPolling()
      if (wasActive) {
        await refreshDetailAfterAnalysis(data)
      }
    }
  } catch (requestError) {
    if (requestError?.status === 404) {
      analysis.value = null
      analysisState.value = ''
      stopAnalysisPolling()
      return
    }
    if (!silent) {
      analysisError.value = requestError.message || '분석 상태를 불러오지 못했습니다.'
    }
  }
}

async function refreshDetailAfterAnalysis(latestAnalysis) {
  try {
    detail.value = await repositoryApi.detail(repositoryId.value)
  } catch {
    // Keep the latest analysis response visible even if refreshing repository details fails.
  }
  if (latestAnalysis) {
    analysis.value = latestAnalysis
    analysisState.value = latestAnalysis?.status || analysisState.value
  }
}

function startAnalysisPolling() {
  stopAnalysisPolling()
  analysisPolling.value = true
  analysisPollTimer = window.setInterval(() => {
    loadAnalysisStatus({ silent: true })
  }, 3000)
}

function stopAnalysisPolling() {
  analysisPolling.value = false
  if (analysisPollTimer) {
    window.clearInterval(analysisPollTimer)
    analysisPollTimer = null
  }
}

function isActiveAnalysisStatus(status) {
  return ['PENDING', 'PROCESSING', 'QUEUED', 'RUNNING', 'REQUESTED', 'IN_PROGRESS'].includes(String(status || '').toUpperCase())
}

async function toggleBookmark() {
  if (!repository.value?.id || !isAuthenticated.value) return

  bookmarkLoading.value = true
  bookmarkError.value = ''
  try {
    if (bookmarked.value) {
      await repositoryApi.removeBookmark(repository.value.id)
      bookmarked.value = false
    } else {
      await repositoryApi.bookmark(repository.value.id)
      bookmarked.value = true
    }
  } catch (requestError) {
    bookmarkError.value = requestError.message || 'Could not update this bookmark.'
  } finally {
    bookmarkLoading.value = false
  }
}

watch(repositoryId, () => {
  bookmarked.value = false
  bookmarkError.value = ''
  analysis.value = null
  analysisError.value = ''
  stopAnalysisPolling()
  showOriginalDescription.value = false
  loadDetail()
})
onMounted(loadDetail)
onBeforeUnmount(stopAnalysisPolling)
</script>

<template>
  <PublicLayout>
    <main class="page-shell repository-detail-shell">
      <RouterLink class="back-link" to="/trending">
        <ArrowLeft :size="18" />
        트렌딩으로 돌아가기
      </RouterLink>

      <section class="repository-detail-hero">
        <div>
          <p class="detail-eyebrow">{{ repository.agentCategory || 'AI frontier' }}</p>
          <h1>{{ repository.fullName || `${repository.owner}/${repository.name}` }}</h1>
          <div class="repository-about">
            <p>{{ aboutDescription }}</p>
            <button
              v-if="canToggleOriginalDescription"
              class="text-toggle-button"
              type="button"
              @click="showOriginalDescription = !showOriginalDescription"
            >
              {{ showOriginalDescription ? '번역으로 보기' : '원문 보기' }}
            </button>
          </div>
        </div>

        <div class="detail-actions">
          <button class="mini-button accent" type="button" @click="requestAnalysis">
            <Sparkles :size="16" />
            분석하기
          </button>
          <button
            class="mini-button bookmark-button"
            :class="{ active: bookmarked }"
            type="button"
            :disabled="!isAuthenticated || bookmarkLoading"
            :title="isAuthenticated ? '' : 'Sign in to bookmark repositories'"
            @click="toggleBookmark"
          >
            <Bookmark :size="16" :fill="bookmarked ? 'currentColor' : 'none'" />
            {{ bookmarkLoading ? '저장 중...' : bookmarked ? '저장됨' : '저장' }}
          </button>
          <RouterLink class="mini-button" :to="`/repositories/${repositoryId}/discussions`">
            <MessageSquare :size="16" />
            Discussion
          </RouterLink>
          <a class="mini-button" :href="repository.htmlUrl" target="_blank" rel="noreferrer">
            <ExternalLink :size="16" />
            GitHub
          </a>
        </div>
      </section>

      <p v-if="bookmarkError" class="inline-error" role="alert">{{ bookmarkError }}</p>

      <section class="repository-detail-grid">
        <article class="detail-panel">
          <h2>Repository signal</h2>
          <div class="metric-row">
            <div class="metric-card">
              <span>Stars</span>
              <strong><Star :size="18" /> {{ formatNumber(repository.stars) }}</strong>
            </div>
            <div class="metric-card">
              <span>Forks</span>
              <strong><GitBranch :size="18" /> {{ formatNumber(repository.forks) }}</strong>
            </div>
            <div class="metric-card">
              <span class="metric-label-with-help">Agent Score <ScoreHelp /></span>
              <strong>{{ repository.agentScore || 0 }}</strong>
            </div>
          </div>

          <div class="detail-copy">
            <h3>README Summary</h3>
            <template v-if="readmePreviewParagraphs.length">
              <p v-for="paragraph in readmePreviewParagraphs" :key="paragraph">{{ paragraph }}</p>
            </template>
            <p v-else>README 요약이 아직 준비되지 않았습니다.</p>
          </div>

          <div class="analysis-actions">
            <p class="analysis-state">
              분석 상태:
              {{ analysisStatusLabel }}
              <span v-if="analysisPolling"> · 갱신 중</span>
            </p>
            <ReportButton
              v-if="analysis?.analysisId || repository.analysisId"
              target-type="REPOSITORY_ANALYSIS"
              :target-id="analysis?.analysisId || repository.analysisId"
              label="분석결과 신고"
              compact
            />
          </div>

          <p v-if="analysisError" class="inline-error" role="alert">{{ analysisError }}</p>

          <div v-if="analysis?.errorMessage" class="detail-copy">
            <h3>Analysis error</h3>
            <p>{{ analysis.errorMessage }}</p>
          </div>

          <div v-if="analysisReportText" class="detail-copy analysis-report-copy">
            <h3>{{ analysisReportTitle }}</h3>
            <pre class="analysis-report-raw">{{ analysisReportText }}</pre>
          </div>

          <div v-else-if="analysisSummary" class="detail-copy">
            <h3>Analysis summary</h3>
            <p>{{ analysisSummary }}</p>
          </div>

          <div v-else-if="parsedAnalysisResult" class="detail-copy">
            <h3>Analysis result</h3>
            <pre class="analysis-result-json">{{ JSON.stringify(parsedAnalysisResult, null, 2) }}</pre>
          </div>
        </article>

        <aside class="detail-panel">
          <h2><TrendingUp :size="22" /> Momentum profile</h2>
          <div class="chart-surface compact-chart">
            <div class="bar" style="height: 44%"></div>
            <div class="bar" style="height: 62%"></div>
            <div class="bar" style="height: 58%"></div>
            <div class="bar" style="height: 82%"></div>
            <div class="bar" style="height: 94%"></div>
          </div>
          <div class="tag-row">
            <span v-if="repository.language" class="tag">{{ repository.language }}</span>
            <span v-for="topic in repository.topics" :key="topic" class="tag">{{ topic }}</span>
          </div>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
