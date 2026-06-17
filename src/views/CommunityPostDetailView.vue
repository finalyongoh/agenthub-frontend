<script setup>
import { ArrowLeft, Send, ThumbsUp } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, currentUser, isAuthenticated } from '@/lib/api'
import { fallbackPosts } from '@/lib/mockData'

const route = useRoute()
const loading = ref(false)
const posts = ref(fallbackPosts)
const comments = ref([])
const error = ref('')
const liked = ref(false)
const likeCount = ref(0)
const form = reactive({ body: '' })

const postId = computed(() => route.params.postId)
const post = computed(() => (
  posts.value.find((item) => String(item.id) === String(postId.value)) ||
  fallbackPosts.find((item) => String(item.id) === String(postId.value)) ||
  fallbackPosts[0]
))
const postIndex = computed(() => posts.value.findIndex((item) => String(item.id) === String(post.value.id)))
const previousPost = computed(() => postIndex.value > 0 ? posts.value[postIndex.value - 1] : null)
const nextPost = computed(() => postIndex.value >= 0 && postIndex.value < posts.value.length - 1 ? posts.value[postIndex.value + 1] : null)

function avatarLabel(name) {
  return (name || 'AH').slice(0, 2).toUpperCase()
}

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

function seedComments() {
  comments.value = [
    {
      id: 'community-comment-1',
      author: 'signal.dev',
      body: 'This lines up with what we are seeing too. Smaller retrieval layers are much easier to ship with agent workflows.',
      createdAt: '2026-06-09T08:15:00Z',
    },
    {
      id: 'community-comment-2',
      author: 'open-runner',
      body: 'Would be interesting to compare local indexes against hosted vector databases for cold-start latency.',
      createdAt: '2026-06-09T11:40:00Z',
    },
  ]
}

async function loadPage() {
  await loadPosts()
  seedComments()
  liked.value = false
  likeCount.value = 0
}

function toggleLike() {
  liked.value = !liked.value
  likeCount.value += liked.value ? 1 : -1
}

function submitComment() {
  if (!isAuthenticated.value) {
    error.value = '로그인 후 댓글을 작성할 수 있습니다.'
    return
  }

  if (!form.body.trim()) {
    error.value = '댓글 내용을 입력해주세요.'
    return
  }

  comments.value = [
    ...comments.value,
    {
      id: `community-comment-${Date.now()}`,
      author: currentUser.value?.name || currentUser.value?.email || 'You',
      body: form.body.trim(),
      createdAt: new Date().toISOString(),
    },
  ]
  form.body = ''
  error.value = ''
}

watch(postId, loadPage)
onMounted(loadPage)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <RouterLink class="back-link" to="/community">
        <ArrowLeft :size="18" />
        Back to community
      </RouterLink>

      <article class="discussion-article community-article">
        <header class="discussion-article-header">
          <span class="trend-card-label">Community post</span>
          <h1>{{ post.title }}</h1>
          <div class="discussion-meta">
            <span>{{ loading ? 'Loading...' : post.status || 'ACTIVE' }}</span>
            <span>{{ post.createdAt?.slice(0, 10) || 'Today' }}</span>
          </div>
        </header>

        <div class="discussion-body">
          <p>{{ post.body }}</p>
        </div>

        <section class="article-support">
          <RouterLink v-if="previousPost" class="article-neighbor-action previous" :to="`/community/${previousPost.id}`">
            <span>Previous</span>
            <strong>{{ previousPost.title }}</strong>
          </RouterLink>
          <div v-else class="article-neighbor-action previous disabled">
            <span>Previous</span>
            <strong>No previous post</strong>
          </div>

          <div class="article-like-zone">
            <button class="like-button" :class="{ active: liked }" type="button" @click="toggleLike">
              <ThumbsUp :size="20" />
              <span>{{ likeCount }}</span>
            </button>
          </div>

          <RouterLink v-if="nextPost" class="article-neighbor-action next" :to="`/community/${nextPost.id}`">
            <span>Next</span>
            <strong>{{ nextPost.title }}</strong>
          </RouterLink>
          <div v-else class="article-neighbor-action next disabled">
            <span>Next</span>
            <strong>No next post</strong>
          </div>
        </section>

        <section class="comment-panel">
          <div class="section-title compact-title">
            <h2>Comments</h2>
            <span class="muted-copy">{{ comments.length }} replies</span>
          </div>

          <div class="comment-list">
            <article v-for="comment in comments" :key="comment.id" class="comment-card">
              <div class="comment-avatar" aria-hidden="true">{{ avatarLabel(comment.author) }}</div>
              <div class="comment-content">
                <div class="comment-meta">
                  <strong>{{ comment.author }}</strong>
                  <span>{{ comment.createdAt?.slice(0, 10) || 'Today' }}</span>
                </div>
                <p>{{ comment.body }}</p>
              </div>
            </article>
          </div>

          <form class="comment-form" @submit.prevent="submitComment">
            <textarea v-model="form.body" placeholder="Write a comment..." />
            <p v-if="error" class="form-error">{{ error }}</p>
            <button class="mini-button accent wide" type="submit">
              <Send :size="16" />
              Comment
            </button>
          </form>
        </section>
      </article>
    </main>
  </PublicLayout>
</template>
