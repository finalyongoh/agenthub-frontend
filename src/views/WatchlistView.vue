<script setup>
import { BellRing, Bookmark, ChevronLeft, ChevronRight, Search, Star, Trash2 } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ScoreHelp from '@/components/ScoreHelp.vue'
import { isAuthenticated, repositoryApi } from '@/lib/api'

const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()
const bookmarks = ref([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const sort = ref('saved')
const loading = ref(false)
const error = ref('')
const removingId = ref('')

const sortedBookmarks = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  const filtered = keyword
    ? bookmarks.value.filter(({ repository }) =>
        [
          repository.fullName,
          repository.description,
          repository.descriptionKo,
          repository.language,
          ...(repository.topics || []),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword)),
      )
    : [...bookmarks.value]

  if (sort.value === 'stars') {
    return filtered.sort((a, b) => b.repository.stars - a.repository.stars)
  }
  if (sort.value === 'score') {
    return filtered.sort((a, b) => b.repository.agentScore - a.repository.agentScore)
  }
  if (sort.value === 'updated') {
    return filtered.sort(
      (a, b) => new Date(b.repository.pushedAt || 0) - new Date(a.repository.pushedAt || 0),
    )
  }

  return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

function formatNumber(value = 0) {
  return new Intl.NumberFormat('en', { notation: value >= 1000 ? 'compact' : 'standard' }).format(
    value,
  )
}

function formatDate(value) {
  if (!value) return '최근 활동 없음'
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

async function loadBookmarks() {
  if (!isAuthenticated.value) return

  loading.value = true
  error.value = ''
  try {
    const data = await repositoryApi.bookmarks({ page: page.value, limit: PAGE_SIZE })
    bookmarks.value = data?.items || []
    total.value = data?.total || 0
  } catch (requestError) {
    bookmarks.value = []
    total.value = 0
    error.value = requestError.message || 'Could not load your watchlist.'
  } finally {
    loading.value = false
  }
}

async function removeBookmark(repositoryId) {
  removingId.value = repositoryId
  error.value = ''
  try {
    await repositoryApi.removeBookmark(repositoryId)
    if (bookmarks.value.length === 1 && page.value > 1) {
      updateRoute(page.value - 1)
    } else {
      await loadBookmarks()
    }
  } catch (requestError) {
    error.value = requestError.message || 'Could not remove this repository.'
  } finally {
    removingId.value = ''
  }
}

function syncFromRoute() {
  page.value = Math.max(1, Number(route.query.page || 1))
  search.value = typeof route.query.q === 'string' ? route.query.q : ''
  sort.value = typeof route.query.sort === 'string' ? route.query.sort : 'saved'
}

function updateRoute(nextPage = 1) {
  router.push({
    path: '/watchlist',
    query: {
      q: search.value.trim() || undefined,
      sort: sort.value !== 'saved' ? sort.value : undefined,
      page: String(nextPage),
    },
  })
}

function changePage(nextPage) {
  if (nextPage < 1 || nextPage > totalPages.value || nextPage === page.value) return
  updateRoute(nextPage)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(
  () => route.query,
  () => {
    syncFromRoute()
    loadBookmarks()
  },
)

onMounted(() => {
  syncFromRoute()
  if (!route.query.page) {
    updateRoute(page.value)
    return
  }
  loadBookmarks()
})
</script>

<template>
  <PublicLayout>
    <main class="page-shell watchlist-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <Bookmark :size="34" />
        <h1>Watchlist를 사용하려면 로그인이 필요합니다</h1>
        <p>관심 있는 레포를 저장하고 주요 변화가 생기면 알림으로 받아보세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <template v-else>
        <section class="watchlist-toolbar">
          <div>
            <div class="section-title watchlist-title">
              <h2><Bookmark :size="22" /> Watchlist</h2>
              <span>{{ total }}개 레포</span>
            </div>
            <p>여기에 저장한 레포의 변경 사항은 알림에 반영됩니다.</p>
          </div>

          <div class="watchlist-controls">
            <label class="watchlist-search">
              <Search :size="17" />
              <input
                v-model="search"
                type="search"
                placeholder="이 페이지에서 필터링"
                aria-label="Watchlist 필터링"
                @input="updateRoute(1)"
              />
            </label>
            <select v-model="sort" aria-label="Sort watchlist" @change="updateRoute(1)">
              <option value="saved">최근 저장순</option>
              <option value="updated">최근 업데이트순</option>
              <option value="stars">Stars 많은 순</option>
              <option value="score">Agent Score 높은 순</option>
            </select>
          </div>
        </section>

        <p v-if="error" class="inline-error" role="alert">{{ error }}</p>

        <section v-if="loading" class="empty-state" aria-live="polite">
          <h2>Watchlist를 불러오는 중입니다...</h2>
        </section>

        <section v-else-if="!bookmarks.length" class="empty-state">
          <Bookmark :size="32" />
          <h2>Watchlist가 비어 있습니다</h2>
          <p>Trending이나 레포 상세 페이지에서 관심 레포를 저장해보세요.</p>
          <RouterLink class="mini-button accent" to="/trending">레포 둘러보기</RouterLink>
        </section>

        <section v-else-if="!sortedBookmarks.length" class="empty-state">
          <Search :size="32" />
          <h2>매칭되는 레포가 없습니다</h2>
          <p>다른 레포 이름, 언어, 토픽으로 다시 검색해보세요.</p>
        </section>

        <section v-else class="watchlist-grid" aria-label="Bookmarked repositories">
          <article v-for="bookmark in sortedBookmarks" :key="bookmark.id" class="watchlist-card">
            <div class="watchlist-card-main">
              <div class="watchlist-card-heading">
                <RouterLink :to="`/repositories/${bookmark.repository.id}`">
                  {{ bookmark.repository.fullName }}
                </RouterLink>
                <span class="watch-status"><BellRing :size="14" /> 추적 중</span>
              </div>

              <p>
                {{
                  bookmark.repository.descriptionKo ||
                  bookmark.repository.description ||
                  '레포 설명이 없습니다.'
                }}
              </p>

              <div class="tag-row">
                <span v-if="bookmark.repository.language" class="tag">{{
                  bookmark.repository.language
                }}</span>
                <span
                  v-for="topic in bookmark.repository.topics?.slice(0, 3)"
                  :key="topic"
                  class="tag"
                  >{{ topic }}</span
                >
              </div>
            </div>

            <div class="watchlist-card-side">
              <span><Star :size="16" /> {{ formatNumber(bookmark.repository.stars) }}</span>
              <span>Score {{ bookmark.repository.agentScore }} <ScoreHelp /></span>
              <small>업데이트 {{ formatDate(bookmark.repository.pushedAt) }}</small>
              <button
                class="remove-watch-button"
                type="button"
                :disabled="removingId === bookmark.repository.id"
                :aria-label="`Remove ${bookmark.repository.fullName} from watchlist`"
                @click="removeBookmark(bookmark.repository.id)"
              >
                <Trash2 :size="16" />
                {{ removingId === bookmark.repository.id ? 'Removing...' : 'Remove' }}
              </button>
            </div>
          </article>
        </section>

        <nav v-if="totalPages > 1" class="pagination-bar" aria-label="Watchlist pages">
          <button
            class="mini-button"
            type="button"
            :disabled="page === 1"
            @click="changePage(page - 1)"
          >
            <ChevronLeft :size="17" /> Previous
          </button>
          <span>{{ page }} / {{ totalPages }}</span>
          <button
            class="mini-button"
            type="button"
            :disabled="page === totalPages"
            @click="changePage(page + 1)"
          >
            Next <ChevronRight :size="17" />
          </button>
        </nav>
      </template>
    </main>
  </PublicLayout>
</template>
