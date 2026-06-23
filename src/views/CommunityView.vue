<script setup>
import { Image as ImageIcon, MessageSquarePlus } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, isAuthenticated } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const posts = ref([])
const error = ref('')
const viewMode = ref('cards')

const isTitleOnly = computed(() => viewMode.value === 'titles')

async function loadPosts() {
  if (!isAuthenticated.value) return

  loading.value = true
  error.value = ''
  try {
    const data = await communityApi.listPosts()
    posts.value = Array.isArray(data) ? data : []
  } catch (requestError) {
    posts.value = []
    error.value = requestError.message || '게시글을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPosts)

function syncFromRoute() {
  viewMode.value = route.query.view === 'titles' ? 'titles' : 'cards'
}

function updateViewMode(nextMode) {
  viewMode.value = nextMode
  router.push({
    path: '/community',
    query: nextMode === 'titles' ? { view: 'titles' } : {},
  })
}

watch(
  () => route.query.view,
  () => {
    syncFromRoute()
  },
)

onMounted(syncFromRoute)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <h1>로그인이 필요합니다</h1>
        <p>커뮤니티 게시판을 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">Sign in</RouterLink>
      </section>

      <section v-else class="board-toolbar">
        <div class="section-title">
          <h2>Community board</h2>
          <span class="muted-copy">{{ loading ? 'Refreshing...' : `${posts.length} posts` }}</span>
        </div>

        <div class="board-actions">
          <div class="view-toggle" aria-label="Post view mode">
            <button type="button" :class="{ active: viewMode === 'cards' }" @click="updateViewMode('cards')">Cards</button>
            <button type="button" :class="{ active: viewMode === 'titles' }" @click="updateViewMode('titles')">Titles</button>
          </div>
          <RouterLink class="mini-button accent" to="/community/new">
            <MessageSquarePlus :size="16" />
            New post
          </RouterLink>
        </div>
      </section>

      <p v-if="error" class="inline-error" role="alert">{{ error }}</p>

      <section v-if="isAuthenticated && loading" class="empty-state">
        <h2>게시글을 불러오는 중입니다.</h2>
      </section>

      <section v-else-if="isAuthenticated && !posts.length" class="empty-state">
        <h2>아직 게시글이 없습니다</h2>
        <p>첫 게시글을 작성해 커뮤니티를 시작해보세요.</p>
        <RouterLink class="mini-button accent" to="/community/new">New post</RouterLink>
      </section>

      <section v-else-if="isAuthenticated" class="board-list community-post-list" :class="{ 'title-only': isTitleOnly }">
        <RouterLink
          v-for="(post, index) in posts"
          :key="post.id"
          class="board-row community-post-card"
          :to="`/community/${post.id}`"
        >
          <span class="board-index">{{ posts.length - index }}</span>
          <div v-if="!isTitleOnly" class="board-thumbnail community-post-media" aria-hidden="true">
            <img v-if="post.authorProfileImageUrl" :src="post.authorProfileImageUrl" :alt="`${post.author || 'User'} profile`" />
            <span v-else>{{ post.author?.slice(0, 2).toUpperCase() || post.title?.slice(0, 2).toUpperCase() || 'AH' }}</span>
          </div>
          <div class="community-post-content">
            <strong>{{ post.title }}</strong>
            <p v-if="!isTitleOnly">{{ post.body }}</p>
            <span class="community-post-meta">
              <span>{{ post.author || 'AgentHub user' }} · {{ post.status }} · {{ post.createdAt?.slice(0, 10) || 'Today' }}</span>
              <span v-if="post.hasImage" class="post-image-indicator"><ImageIcon :size="14" /> Image</span>
            </span>
          </div>
        </RouterLink>
      </section>
    </main>
  </PublicLayout>
</template>
