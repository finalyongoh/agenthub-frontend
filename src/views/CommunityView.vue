<script setup>
import { MessageSquarePlus, Send } from '@lucide/vue'
import { onMounted, reactive, ref } from 'vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, isAuthenticated } from '@/lib/api'
import { fallbackPosts } from '@/lib/mockData'

const loading = ref(false)
const error = ref('')
const posts = ref(fallbackPosts)
const form = reactive({
  title: '',
  body: '',
})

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

async function submit() {
  if (!isAuthenticated.value) {
    error.value = '게시글 작성은 로그인 후 사용할 수 있습니다.'
    return
  }

  error.value = ''
  try {
    await communityApi.createPost(form)
    form.title = ''
    form.body = ''
    await loadPosts()
  } catch (err) {
    error.value = err.message || '게시글 작성에 실패했습니다.'
  }
}

onMounted(loadPosts)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <section class="page-hero compact-hero">
        <div>
          <p class="section-kicker">Community layer</p>
          <h1>Operator notes, field reports, and shared experiments</h1>
        </div>
      </section>

      <section class="community-grid">
        <form class="community-composer" @submit.prevent="submit">
          <div class="section-title composer-title">
            <h2><MessageSquarePlus :size="22" /> Start a discussion</h2>
          </div>
          <input v-model="form.title" type="text" placeholder="Post title" />
          <textarea v-model="form.body" placeholder="Share what you're seeing in the ecosystem..." />
          <p v-if="error" class="form-error">{{ error }}</p>
          <button class="mini-button accent wide" type="submit">
            <Send :size="16" />
            Publish
          </button>
        </form>

        <section class="community-feed">
          <div class="section-title">
            <h2>Latest posts</h2>
            <span class="muted-copy">{{ loading ? 'Refreshing...' : `${posts.length} entries` }}</span>
          </div>

          <article v-for="post in posts" :key="post.id" class="post-card">
            <strong>{{ post.title }}</strong>
            <p>{{ post.body }}</p>
            <span>{{ post.status }} · {{ post.createdAt?.slice(0, 10) || 'Today' }}</span>
          </article>
        </section>
      </section>
    </main>
  </PublicLayout>
</template>
