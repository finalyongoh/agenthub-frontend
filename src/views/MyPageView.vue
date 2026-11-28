<script setup>
import { ArrowUpRight, Bell, Bookmark, FileText, Mail, Pencil, ShieldCheck } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { authApi, communityApi, currentUser, notificationApi, repositoryApi } from '@/lib/api'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const bookmarks = ref([])
const bookmarkTotal = ref(0)
const unreadCount = ref(0)
const posts = ref([])

const user = computed(() => currentUser.value || {})
const userInitial = computed(
  () => user.value.nickname?.slice(0, 1) || user.value.email?.slice(0, 1)?.toUpperCase() || 'A',
)
const myPosts = computed(() =>
  posts.value.filter((post) => String(post.userId) === String(user.value.id)),
)
const loginProviderLabel = computed(() => {
  const provider = String(user.value.loginProvider || 'EMAIL').toUpperCase()
  if (provider === 'GITHUB') return 'GitHub'
  if (provider === 'GOOGLE') return 'Google'
  return 'Email'
})

function saveProfile(profile) {
  currentUser.value = profile
  localStorage.setItem('agenthubUser', JSON.stringify(profile))
}

async function loadMyPage() {
  loading.value = true
  error.value = ''
  try {
    const [profile, bookmarkData, postData, unreadData] = await Promise.all([
      authApi.me(),
      repositoryApi.bookmarks({ page: 1, limit: 4 }),
      communityApi.listPosts(),
      notificationApi.unreadCount(),
    ])
    saveProfile(profile)
    bookmarks.value = bookmarkData?.items || []
    bookmarkTotal.value = bookmarkData?.total || 0
    posts.value = Array.isArray(postData) ? postData : []
    unreadCount.value = unreadData?.count || 0
  } catch (requestError) {
    if (requestError.status === 401) {
      router.replace('/login')
      return
    }
    error.value = requestError.message || '마이페이지 정보를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

onMounted(loadMyPage)
</script>

<template>
  <PublicLayout>
    <main class="page-shell mypage-shell">
      <section class="mypage-profile">
        <div class="mypage-avatar">
          <img
            v-if="user.profileImageUrl"
            :src="user.profileImageUrl"
            :alt="`${user.nickname || 'User'} profile`"
          />
          <span v-else>{{ userInitial }}</span>
        </div>
        <div class="mypage-profile-copy">
          <span class="trend-card-label">My page</span>
          <h1>{{ user.nickname || 'AgentHub user' }}</h1>
          <p><Mail :size="16" /> {{ user.email }}</p>
          <div class="mypage-badge-row">
            <span class="mypage-role"><ShieldCheck :size="15" /> {{ user.role || 'USER' }}</span>
            <span class="mypage-role provider-badge">{{ loginProviderLabel }}</span>
          </div>
        </div>
        <RouterLink class="mini-button accent mypage-edit-link" to="/mypage/edit">
          <Pencil :size="16" />
          정보 수정
        </RouterLink>
      </section>

      <p v-if="error" class="form-error">{{ error }}</p>

      <section class="mypage-stat-grid" aria-label="Account summary">
        <RouterLink class="mypage-stat-card" to="/watchlist">
          <Bookmark :size="22" />
          <strong>{{ loading ? '—' : bookmarkTotal }}</strong>
          <span>저장한 레포</span>
        </RouterLink>
        <RouterLink class="mypage-stat-card" to="/community">
          <FileText :size="22" />
          <strong>{{ loading ? '—' : myPosts.length }}</strong>
          <span>작성한 게시글</span>
        </RouterLink>
        <RouterLink class="mypage-stat-card" to="/notifications">
          <Bell :size="22" />
          <strong>{{ loading ? '—' : unreadCount }}</strong>
          <span>읽지 않은 알림</span>
        </RouterLink>
      </section>

      <div class="mypage-content-grid">
        <section class="mypage-panel">
          <div class="mypage-panel-heading">
            <div>
              <span>Watchlist</span>
              <h2>Saved repositories</h2>
            </div>
            <RouterLink to="/watchlist">View all <ArrowUpRight :size="16" /></RouterLink>
          </div>

          <div v-if="loading" class="mypage-empty">Loading...</div>
          <div v-else-if="!bookmarks.length" class="mypage-empty">아직 저장한 레포가 없습니다.</div>
          <div v-else class="mypage-item-list">
            <RouterLink
              v-for="bookmark in bookmarks"
              :key="bookmark.id"
              class="mypage-list-item"
              :to="`/repositories/${bookmark.repository.id}`"
            >
              <div>
                <strong>{{ bookmark.repository.fullName }}</strong>
                <span
                  >{{ bookmark.repository.language || 'Mixed' }} ·
                  {{ Number(bookmark.repository.stars || 0).toLocaleString() }} stars</span
                >
              </div>
              <ArrowUpRight :size="17" />
            </RouterLink>
          </div>
        </section>

        <section class="mypage-panel">
          <div class="mypage-panel-heading">
            <div>
              <span>Community</span>
              <h2>My posts</h2>
            </div>
            <RouterLink to="/community/new">Write post <ArrowUpRight :size="16" /></RouterLink>
          </div>

          <div v-if="loading" class="mypage-empty">Loading...</div>
          <div v-else-if="!myPosts.length" class="mypage-empty">아직 작성한 게시글이 없습니다.</div>
          <div v-else class="mypage-item-list">
            <RouterLink
              v-for="post in myPosts.slice(0, 4)"
              :key="post.id"
              class="mypage-list-item"
              :to="`/community/${post.id}`"
            >
              <div>
                <strong>{{ post.title }}</strong>
                <span
                  >{{ post.createdAt?.slice(0, 10)
                  }}<template v-if="post.hasImage"> · Image</template></span
                >
              </div>
              <ArrowUpRight :size="17" />
            </RouterLink>
          </div>
        </section>
      </div>
    </main>
  </PublicLayout>
</template>
