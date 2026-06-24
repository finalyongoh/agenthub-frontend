<script setup>
import { ArrowLeft, Bookmark, ExternalLink, GitBranch, MessageSquare, Sparkles, Star, TrendingUp } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ReportButton from '@/components/ReportButton.vue'
import ScoreHelp from '@/components/ScoreHelp.vue'
import { isAuthenticated, repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const route = useRoute()
const detail = ref(null)
const loading = ref(false)
const analysisState = ref('')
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

async function loadDetail() {
  loading.value = true
  analysisState.value = ''
  try {
    detail.value = await repositoryApi.detail(repositoryId.value)
  } catch {
    detail.value = fallbackRepository.value || fallbackRepositories[0]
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

  try {
    const data = await repositoryApi.analysis(repository.value.id)
    analysisState.value = data?.status || 'requested'
    await loadDetail()
  } catch {
    analysisState.value = 'unavailable'
  }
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
  showOriginalDescription.value = false
  loadDetail()
})
onMounted(loadDetail)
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
              {{ loading ? '로딩 중' : analysisState || repository.analysisStatus || (repository.hasAnalysis ? '준비됨' : '요청 전') }}
            </p>
            <ReportButton
              v-if="repository.analysisId"
              target-type="REPOSITORY_ANALYSIS"
              :target-id="repository.analysisId"
              label="분석결과 신고"
              compact
            />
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
