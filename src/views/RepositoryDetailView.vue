<script setup>
import {
  Activity,
  ArrowLeft,
  Bookmark,
  CalendarClock,
  ExternalLink,
  GitBranch,
  MessageSquare,
  Sparkles,
  Star,
  Tags,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
const analysisReportElement = ref(null)
let analysisPollTimer = null
let mermaidModule = null
const bookmarked = ref(false)
const bookmarkLoading = ref(false)
const bookmarkError = ref('')
const showOriginalDescription = ref(false)

const repositoryId = computed(() => route.params.id)
const fallbackRepository = computed(() =>
  fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)),
)
const repository = computed(
  () => detail.value || fallbackRepository.value || fallbackRepositories[0],
)
const readmePreviewParagraphs = computed(() => {
  const source = repository.value?.readmeSummary || repository.value?.readmePreview || ''
  return formatReadmePreview(source)
})
const aboutDescription = computed(() => {
  if (showOriginalDescription.value)
    return repository.value?.description || repository.value?.descriptionKo || ''
  return repository.value?.descriptionKo || repository.value?.description || ''
})
const currentAnalysisStatus = computed(() => {
  if (loading.value) return '로딩 중'
  return (
    analysisState.value ||
    analysis.value?.status ||
    repository.value?.analysisStatus ||
    (repository.value?.hasAnalysis ? '준비됨' : '요청 전')
  )
})
const analysisStatusLabel = computed(() => formatAnalysisStatus(currentAnalysisStatus.value))
const isAnalysisBusy = computed(() =>
  ['PROCESSING', 'RUNNING', 'IN_PROGRESS'].includes(
    String(currentAnalysisStatus.value || '').toUpperCase(),
  ),
)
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
  return (
    result.summary ||
    result.analysis_summary ||
    result.readme_summary ||
    result.report?.summary ||
    ''
  )
})
const analysisReportTitle = computed(() => {
  const result = parsedAnalysisResult.value
  const title =
    analysis.value?.reportTitle ||
    analysis.value?.report_title ||
    result?.analysis_report?.title ||
    result?.report?.title ||
    'Analysis report'

  return formatAnalysisReportTitle(title)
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
const analysisReportText = computed(() => normalizeAnalysisReportText(analysisReportBody.value))
const analysisReportHtml = computed(() => renderMarkdown(analysisReportText.value))
const repoProfileItems = computed(() => [
  {
    label: '주요 언어',
    value: repository.value?.language || '미확인',
  },
  {
    label: '최근 업데이트',
    value: formatDate(repository.value?.pushedAt || repository.value?.updatedAt),
  },
  {
    label: 'Agent Score',
    value: `${repository.value?.agentScore || 0}점`,
  },
])
const repoInterestItems = computed(() => [
  {
    label: 'Stars',
    value: formatNumber(repository.value?.stars),
    icon: Star,
  },
  {
    label: 'Forks',
    value: formatNumber(repository.value?.forks),
    icon: GitBranch,
  },
])
const topTopics = computed(() => {
  const topics = Array.isArray(repository.value?.topics)
    ? repository.value.topics
    : String(repository.value?.topics || '')
        .split(',')
        .map((topic) => topic.trim())
        .filter(Boolean)
  return topics.slice(0, 12)
})
const quickTakeText = computed(() => {
  const name = repository.value?.fullName || repository.value?.name || '이 레포'
  const category = repository.value?.agentCategory || repository.value?.language || 'AI 도구'
  const topics = topTopics.value.slice(0, 3).join(', ')
  const summary = readmePreviewParagraphs.value[0] || aboutDescription.value || ''
  const topicText = topics
    ? `${topics} 흐름과 함께 살펴볼 만한`
    : '현재 수집된 신호를 기준으로 살펴볼 만한'

  if (summary) {
    return `${name}은 ${category} 영역의 레포입니다. ${topicText} 프로젝트이며, README 요약과 분석 결과를 함께 보면 실제 활용 방향을 더 빠르게 파악할 수 있어요.`
  }

  return `${name}은 ${category} 영역의 레포입니다. 아직 README 요약이 충분하지 않아, 분석 결과와 GitHub 원문을 함께 확인하는 것을 추천해요.`
})
const canToggleOriginalDescription = computed(() =>
  Boolean(
    repository.value?.descriptionKo &&
    repository.value?.description &&
    repository.value.descriptionKo !== repository.value.description,
  ),
)

function formatNumber(value) {
  if (!value) return '0'
  return Number(value).toLocaleString()
}

function formatDate(value) {
  if (!value) return '최근 활동 없음'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '최근 활동 없음'
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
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

function normalizeAnalysisReportText(value) {
  return decodeHtmlEntities(String(value || ''))
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '  ')
    .replace(/\[확인 불가]\s*/g, '')
    .replace(
      /([^\n])\s+((?:\*\*)?(?:프로젝트 설명|대상 독자|주요 기술|아키텍처 개요|프로젝트가 해결하는 문제|핵심 기능과 대표 사용 사례|전체 동작 방식)(?:\*\*)?\s*:)/g,
      '$1\n\n$2',
    )
    .trim()
}

function formatAnalysisReportTitle(title) {
  const fallbackName = repository.value?.fullName || repository.value?.name || '프로젝트'
  const text = String(title || '').trim()

  if (!text || /^analysis report$/i.test(text)) return `${fallbackName} 기술 분석 보고서`
  return text.replace(/^AgentTrace(?=\s|$)/i, fallbackName)
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderInlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(
      /\[([^\]]+)]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
    )
}

function renderMarkdown(source) {
  const markdown = String(source || '')
    .trim()
    .replace(/([^\n])\s+(\d+\.\s+)/g, '$1\n$2')
  if (!markdown) return ''

  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const html = []
  let paragraph = []
  let listItems = []
  let listType = ''
  let inCodeBlock = false
  let codeLines = []
  let codeBlockLanguage = ''

  const flushParagraph = () => {
    if (!paragraph.length) return
    html.push(`<p>${renderInlineMarkdown(paragraph.join(' '))}</p>`)
    paragraph = []
  }

  const flushList = () => {
    if (!listItems.length) return
    const tag = listType === 'ol' ? 'ol' : 'ul'
    html.push(
      `<${tag}>${listItems.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</${tag}>`,
    )
    listItems = []
    listType = ''
  }

  const flushCodeBlock = () => {
    if (!codeLines.length) return
    const code = codeLines.join('\n').trim()
    if (isMermaidCode(codeBlockLanguage, code)) {
      html.push(`<pre class="mermaid">${escapeHtml(normalizeMermaidDiagramLabels(code))}</pre>`)
    } else {
      html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
    }
    codeLines = []
    codeBlockLanguage = ''
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()

    const codeFence = line.trim().match(/^```(\w+)?/)
    if (codeFence) {
      if (inCodeBlock) {
        flushCodeBlock()
        inCodeBlock = false
      } else {
        flushParagraph()
        flushList()
        inCodeBlock = true
        codeBlockLanguage = codeFence[1] || ''
      }
      continue
    }

    if (inCodeBlock) {
      codeLines.push(rawLine)
      continue
    }

    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/)
    if (heading) {
      flushParagraph()
      flushList()
      const level = Math.min(heading[1].length + 2, 5)
      html.push(`<h${level}>${renderInlineMarkdown(heading[2].trim())}</h${level}>`)
      continue
    }

    const list = line.match(/^\s*[-*]\s+(.+)$/)
    if (list) {
      flushParagraph()
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(list[1].trim())
      continue
    }

    const orderedList = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (orderedList) {
      flushParagraph()
      if (listType && listType !== 'ol') flushList()
      listType = 'ol'
      listItems.push(orderedList[1].trim())
      continue
    }

    paragraph.push(line.trim())
  }

  flushCodeBlock()
  flushParagraph()
  flushList()

  return html.join('')
}

function isMermaidCode(language, code) {
  return (
    String(language || '').toLowerCase() === 'mermaid' ||
    /^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|journey|gantt|pie|mindmap|timeline)\b/.test(
      code.trim(),
    )
  )
}

function normalizeMermaidDiagramLabels(code) {
  const labelMap = new Map([
    ['Inicio', 'Start'],
    ['Instalación', 'Installation'],
    ['Configuración', 'Configuration'],
    ['Interacción con el Agente', 'Agent Interaction'],
    ['Uso de Modelos', 'Model Usage'],
    ['Bucle de Aprendizaje', 'Learning Loop'],
    ['Automatizaciones', 'Automations'],
    ['Delegación y Paralelización', 'Delegation and Parallelization'],
    ['Finalización', 'Completion'],
    ['Reinicio', 'Restart'],
    ['시작', 'Start'],
    ['설치', 'Installation'],
    ['설정', 'Configuration'],
    ['구성', 'Configuration'],
    ['에이전트 상호작용', 'Agent Interaction'],
    ['모델 사용', 'Model Usage'],
    ['학습 루프', 'Learning Loop'],
    ['자동화', 'Automations'],
    ['위임 및 병렬화', 'Delegation and Parallelization'],
    ['완료', 'Completion'],
    ['종료', 'Completion'],
    ['재시작', 'Restart'],
  ])

  const normalizeLabel = (label) => labelMap.get(label.trim()) || label

  return String(code || '')
    .replace(/\["([^"]+)"\]/g, (_, label) => `["${normalizeLabel(label)}"]`)
    .replace(/\['([^']+)'\]/g, (_, label) => `["${normalizeLabel(label)}"]`)
    .replace(/\[([^\][\n]+)\]/g, (_, label) => `[${normalizeLabel(label)}]`)
}

async function renderMermaidDiagrams() {
  await nextTick()
  const nodes = Array.from(analysisReportElement.value?.querySelectorAll('.mermaid') || [])
  if (!nodes.length) return

  try {
    const mermaid = await loadMermaid()
    nodes.forEach((node) => node.removeAttribute('data-processed'))
    await mermaid.run({ nodes, suppressErrors: true })
  } catch (error) {
    console.warn('Mermaid diagram rendering failed.', error)
  }
}

async function loadMermaid() {
  if (mermaidModule) return mermaidModule

  const module = await import('mermaid')
  mermaidModule = module.default
  mermaidModule.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    layout: 'dagre',
    look: 'classic',
    flowchart: {
      htmlLabels: true,
      nodeSpacing: 56,
      rankSpacing: 72,
      padding: 18,
      wrappingWidth: 220,
    },
    themeVariables: {
      primaryColor: '#eaf6ff',
      primaryTextColor: '#172033',
      primaryBorderColor: '#b8d8ee',
      lineColor: '#0b7db7',
      fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: '16px',
    },
  })
  return mermaidModule
}

function formatAnalysisStatus(status) {
  const normalized = String(status || '').toUpperCase()
  if (['COMPLETED', 'COMPLETED_WITH_LIMITATIONS'].includes(normalized)) return '분석 완료'
  if (['PROCESSING', 'RUNNING', 'IN_PROGRESS'].includes(normalized)) return '분석 중'
  if (['PENDING', 'QUEUED', 'REQUESTED'].includes(normalized)) return '분석 필요'
  if (normalized === 'FAILED') return '분석 실패'
  if (normalized === 'UNAVAILABLE') return '확인 불가'
  return status || '요청 전'
}

function isReadmeNoise(line) {
  const lower = line.toLowerCase()
  const navigationWordCount = [
    'english',
    'documentation',
    'docs',
    'blog',
    'paper',
    'twitter',
    'slack',
    'discord',
    'forum',
  ].filter((token) => lower.includes(token)).length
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
  return ['PENDING', 'PROCESSING', 'QUEUED', 'RUNNING', 'REQUESTED', 'IN_PROGRESS'].includes(
    String(status || '').toUpperCase(),
  )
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
  if (isAuthenticated.value) loadDetail()
})
watch(isAuthenticated, (authenticated) => {
  if (authenticated) {
    loadDetail()
  } else {
    detail.value = null
    analysis.value = null
    analysisError.value = ''
    stopAnalysisPolling()
  }
})
watch(analysisReportHtml, renderMermaidDiagrams, { flush: 'post' })
onMounted(() => {
  if (isAuthenticated.value) loadDetail()
})
onBeforeUnmount(stopAnalysisPolling)
</script>

<template>
  <PublicLayout>
    <main class="page-shell repository-detail-shell">
      <RouterLink class="back-link" to="/trending">
        <ArrowLeft :size="18" />
        트렌딩으로 돌아가기
      </RouterLink>

      <section v-if="!isAuthenticated" class="login-required-state">
        <Sparkles :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>레포 상세 정보와 AgentTrace 분석 결과를 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <template v-else>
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
            <section class="quick-take-card" aria-label="레포 빠른 판단">
              <div class="quick-take-icon">
                <Sparkles :size="20" />
              </div>
              <div>
                <h2>인사이트</h2>
                <p>{{ quickTakeText }}</p>
              </div>
            </section>

            <div class="detail-copy">
              <h3>README 요약</h3>
              <template v-if="readmePreviewParagraphs.length">
                <p v-for="paragraph in readmePreviewParagraphs" :key="paragraph">{{ paragraph }}</p>
              </template>
              <p v-else>README 요약이 아직 준비되지 않았습니다.</p>
            </div>

            <div class="analysis-actions">
              <div class="analysis-status-card" aria-label="분석 상태">
                <span class="analysis-status-label">분석 상태</span>
                <strong class="analysis-status-pill">
                  <span v-if="isAnalysisBusy" class="analysis-spinner" aria-hidden="true"></span>
                  {{ analysisStatusLabel }}
                </strong>
              </div>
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

            <section
              v-if="analysisReportText"
              class="analysis-report-card"
              aria-label="AgentTrace 분석 보고서"
            >
              <div class="analysis-report-header">
                <span class="report-kicker">AgentTrace Report</span>
                <h3>{{ analysisReportTitle }}</h3>
              </div>
              <div
                ref="analysisReportElement"
                class="analysis-markdown"
                v-html="analysisReportHtml"
              ></div>
            </section>

            <div v-else-if="analysisSummary" class="detail-copy">
              <h3>Analysis summary</h3>
              <p>{{ analysisSummary }}</p>
            </div>

            <div v-else-if="parsedAnalysisResult" class="detail-copy">
              <h3>Analysis result</h3>
              <pre class="analysis-result-json">{{
                JSON.stringify(parsedAnalysisResult, null, 2)
              }}</pre>
            </div>
          </article>

          <aside class="detail-panel repo-profile-panel">
            <h2><Activity :size="22" /> Repository 정보</h2>
            <div class="repo-profile-list">
              <div v-for="item in repoProfileItems" :key="item.label" class="repo-profile-item">
                <span class="repo-profile-label">
                  {{ item.label }}
                  <ScoreHelp v-if="item.label === 'Agent Score'" />
                </span>
                <strong>{{ item.value }}</strong>
              </div>
              <div class="repo-profile-item repo-interest-item">
                <span class="repo-profile-label">관심도</span>
                <div class="repo-interest-grid">
                  <div
                    v-for="item in repoInterestItems"
                    :key="item.label"
                    class="repo-interest-metric"
                  >
                    <component :is="item.icon" :size="17" />
                    <span>{{ item.label }}</span>
                    <strong>{{ item.value }}</strong>
                  </div>
                </div>
              </div>
            </div>
            <div class="repo-topic-block">
              <h3><Tags :size="16" /> 주요 토픽</h3>
              <div v-if="topTopics.length" class="tag-row">
                <span v-for="topic in topTopics" :key="topic" class="tag">{{ topic }}</span>
              </div>
              <p v-else class="muted-copy">등록된 토픽이 없습니다.</p>
            </div>
            <div class="repo-profile-note">
              <CalendarClock :size="17" />
              <span
                >최근 업데이트와 Agent Score를 함께 보면 지금 살펴볼 가치가 있는 레포인지 빠르게
                판단할 수 있어요.</span
              >
            </div>
          </aside>
        </section>
      </template>
    </main>
  </PublicLayout>
</template>
