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

const repositoryId = computed(() => route.params.id)
const fallbackRepository = computed(() => fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)))
const repository = computed(() => detail.value || fallbackRepository.value || fallbackRepositories[0])
const readmePreviewParagraphs = computed(() => {
  const source = repository.value?.readmeSummary || repository.value?.readmePreview || ''
  return formatReadmePreview(source)
})

function formatNumber(value) {
  if (!value) return '0'
  return Number(value).toLocaleString()
}

function formatReadmePreview(source) {
  if (!source) return []

  const withoutCodeBlocks = String(source).replace(/```[\s\S]*?```/g, ' ')
  const cleanedLines = withoutCodeBlocks
    .replace(/!\[[^\]]*]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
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
    .filter((line) => line && !/^\|?[\s:-]+\|?$/.test(line))

  const paragraphs = []
  for (const line of cleanedLines) {
    if (paragraphs.join(' ').length > 900 || paragraphs.length >= 4) break
    paragraphs.push(line)
  }

  return paragraphs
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
  loadDetail()
})
onMounted(loadDetail)
</script>

<template>
  <PublicLayout>
    <main class="page-shell repository-detail-shell">
      <RouterLink class="back-link" to="/trending">
        <ArrowLeft :size="18" />
        Back to trending
      </RouterLink>

      <section class="repository-detail-hero">
        <div>
          <p class="detail-eyebrow">{{ repository.agentCategory || 'AI frontier' }}</p>
          <h1>{{ repository.fullName || `${repository.owner}/${repository.name}` }}</h1>
          <p>{{ repository.description }}</p>
        </div>

        <div class="detail-actions">
          <button class="mini-button accent" type="button" @click="requestAnalysis">
            <Sparkles :size="16" />
            Analyze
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
            {{ bookmarkLoading ? 'Saving...' : bookmarked ? 'Saved' : 'Bookmark' }}
          </button>
          <RouterLink class="mini-button" :to="`/repositories/${repositoryId}/discussions`">
            <MessageSquare :size="16" />
            Discussions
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
            <h3>README Preview</h3>
            <template v-if="readmePreviewParagraphs.length">
              <p v-for="paragraph in readmePreviewParagraphs" :key="paragraph">{{ paragraph }}</p>
            </template>
            <p v-else>No README summary is available yet.</p>
          </div>

          <div class="analysis-actions">
            <p class="analysis-state">
              Analysis status:
              {{ loading ? 'loading' : analysisState || repository.analysisStatus || (repository.hasAnalysis ? 'ready' : 'not requested') }}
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
