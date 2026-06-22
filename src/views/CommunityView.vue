<script setup>
import { Image as ImageIcon, MessageSquarePlus } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi } from '@/lib/api'
import { fallbackPosts } from '@/lib/mockData'

const loading = ref(false)
const posts = ref(fallbackPosts)
const viewMode = ref('cards')

const isTitleOnly = computed(() => viewMode.value === 'titles')

async function loadPosts() {
  loading.value = true
  try {
    const data = await communityApi.listPosts()
    posts.value = Array.isArray(data) && data.length ? data : fallbackPosts
  } catch {
    posts.value = fallbackPosts
  } finally {
    loading.value = false
  }
}

onMounted(loadPosts)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <section class="board-toolbar">
        <div class="section-title">
          <h2>Community board</h2>
          <span class="muted-copy">{{ loading ? 'Refreshing...' : `${posts.length} posts` }}</span>
        </div>

        <div class="board-actions">
          <div class="view-toggle" aria-label="Post view mode">
            <button type="button" :class="{ active: viewMode === 'cards' }" @click="viewMode = 'cards'">Cards</button>
            <button type="button" :class="{ active: viewMode === 'titles' }" @click="viewMode = 'titles'">Titles</button>
          </div>
          <RouterLink class="mini-button accent" to="/community/new">
            <MessageSquarePlus :size="16" />
            New post
          </RouterLink>
        </div>
      </section>

      <section class="board-list community-post-list" :class="{ 'title-only': isTitleOnly }">
        <RouterLink
          v-for="(post, index) in posts"
          :key="post.id"
          class="board-row community-post-card"
          :to="`/community/${post.id}`"
        >
          <span class="board-index">{{ posts.length - index }}</span>
          <div v-if="!isTitleOnly" class="board-thumbnail community-post-media" aria-hidden="true">
            {{ post.title?.slice(0, 2).toUpperCase() || 'AH' }}
          </div>
          <div class="community-post-content">
            <strong>{{ post.title }}</strong>
            <p v-if="!isTitleOnly">{{ post.body }}</p>
            <span class="community-post-meta">
              <span>General · {{ post.status }} · {{ post.createdAt?.slice(0, 10) || 'Today' }}</span>
              <span v-if="post.hasImage" class="post-image-indicator"><ImageIcon :size="14" /> Image</span>
            </span>
          </div>
        </RouterLink>
      </section>
    </main>
  </PublicLayout>
</template>
