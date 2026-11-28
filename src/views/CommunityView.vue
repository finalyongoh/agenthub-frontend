<script setup>
import { Image as ImageIcon, MessageSquarePlus } from '@lucide/vue'
import { onMounted, ref } from 'vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, isAuthenticated } from '@/lib/api'

const loading = ref(false)
const posts = ref([])
const error = ref('')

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
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <section v-if="!isAuthenticated" class="login-required-state">
        <MessageSquarePlus :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>커뮤니티 게시판을 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <section v-else class="board-toolbar">
        <div class="section-title">
          <h2>Community board</h2>
          <span class="muted-copy">{{ loading ? 'Refreshing...' : `${posts.length} posts` }}</span>
        </div>

        <div class="board-actions">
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

      <section v-else-if="isAuthenticated" class="board-list community-post-list title-only">
        <RouterLink
          v-for="(post, index) in posts"
          :key="post.id"
          class="board-row community-post-card"
          :to="`/community/${post.id}`"
        >
          <span class="board-index">{{ posts.length - index }}</span>
          <div class="community-post-content">
            <strong>{{ post.title }}</strong>
            <span class="community-post-meta">
              <span
                >{{ post.author || 'AgentHub user' }} ·
                {{ post.createdAt?.slice(0, 10) || 'Today' }}</span
              >
              <span v-if="post.hasImage" class="post-image-indicator"
                ><ImageIcon :size="14" /> Image</span
              >
            </span>
          </div>
        </RouterLink>
      </section>
    </main>
  </PublicLayout>
</template>
