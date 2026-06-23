<script setup>
import { Flame, Radar, Rocket, Search, Sparkles } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import RepositoryCard from '@/components/RepositoryCard.vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, repositoryApi } from '@/lib/api'

const router = useRouter()
const query = ref('')
const repositories = ref([])
const loading = ref(false)
const error = ref('')

const weeklyTrending = computed(() => repositories.value.slice(0, 2))
const explodingNow = computed(() => repositories.value.slice(2, 4))

async function loadRepositories() {
  if (!isAuthenticated.value) return

  loading.value = true
  error.value = ''
  try {
    const data = await repositoryApi.list({
      sort: 'stars',
      order: 'desc',
      page: 1,
      limit: 8,
    })
    repositories.value = data?.items || []
  } catch (requestError) {
    repositories.value = []
    error.value = requestError.message || '레포지토리를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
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

onMounted(loadRepositories)
</script>

<template>
  <PublicLayout>
    <main class="home-main">
      <section class="hero-section">
        <h1>Discover the fastest-growing AI repositories</h1>
        <p>Real-time analytics and intelligence on the open-source AI ecosystem. Track trending models, frameworks, and datasets.</p>

        <form class="command-search" @submit.prevent="search">
          <Search :size="24" />
          <input v-model="query" type="search" placeholder="Search repos, users, or topics..." />
          <kbd>Enter</kbd>
        </form>

        <div class="popular-topics" aria-label="Popular topics">
          <span>Popular:</span>
          <button type="button" @click="openTopic('LLM')">LLM</button>
          <button type="button" @click="openTopic('Agentic Frameworks')">Agentic Frameworks</button>
          <button type="button" @click="openTopic('RAG')">RAG</button>
          <button type="button" @click="openTopic('Datasets')">Datasets</button>
        </div>
      </section>

      <section class="content-grid">
        <div class="main-column">
          <div class="section-title">
            <h2><Flame :size="26" /> Weekly Trending</h2>
            <RouterLink to="/trending?page=1">View all →</RouterLink>
          </div>

          <section v-if="!isAuthenticated" class="empty-state">
            <h2>로그인이 필요합니다</h2>
            <p>실시간 트렌딩 레포와 검색 기능을 사용하려면 로그인해주세요.</p>
            <RouterLink class="mini-button accent" to="/login">Sign in</RouterLink>
          </section>

          <section v-else-if="loading" class="empty-state">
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
            <h2><Rocket :size="26" /> Exploding Now</h2>
          </div>

          <div v-if="explodingNow.length" class="ranking-list">
            <RouterLink v-for="(repo, index) in explodingNow" :key="repo.id" class="ranking-row" :to="`/repositories/${repo.id}`">
              <span class="rank">{{ index + 1 }}</span>
              <div>
                <strong>{{ repo.name }}</strong>
                <p>{{ repo.readmeSummary || repo.description }}</p>
              </div>
              <span class="velocity-number">+{{ index === 0 ? '340' : '210' }}%</span>
              <svg viewBox="0 0 120 36" role="img" aria-label="Velocity sparkline">
                <polyline points="2,28 25,25 48,29 72,16 94,20 118,6" />
              </svg>
            </RouterLink>
          </div>
        </div>

        <aside class="insight-column">
          <article class="brief-card">
            <div class="brief-title">
              <Sparkles :size="22" />
              <strong>Intelligence Brief</strong>
            </div>
            <p>
              This week shows a massive pivot towards on-device SLMs. Rust-based inference engines grew by 42% in collective stars, while monolithic model stacks slowed.
            </p>
          </article>

          <article class="brief-card">
            <h2><Radar :size="22" /> Weekly Preview</h2>
            <div class="radar-item">
              <strong>Meta Llama 3.1 tooling</strong>
              <span>Community fine-tuning scripts emerging rapidly.</span>
            </div>
            <div class="radar-item">
              <strong>Ollama v0.2 Release</strong>
              <span>Spike in ecosystem plugins following concurrency update.</span>
            </div>
            <RouterLink class="wide-link" to="/weeklyreport">Read Weekly Report</RouterLink>
          </article>
        </aside>
      </section>
    </main>
  </PublicLayout>
</template>
