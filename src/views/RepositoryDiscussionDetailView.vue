<script setup>
import { ArrowLeft, Send, ThumbsUp } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { discussionApi, isAuthenticated, repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const route = useRoute()
const loading = ref(false)
const repositoryDetail = ref(null)
const discussions = ref([])
const comments = ref([])
const error = ref('')
const liked = ref(false)
const likeCount = ref(0)
const form = reactive({ body: '' })

const repositoryId = computed(() => route.params.id)
const discussionId = computed(() => route.params.discussionId)
const fallbackRepository = computed(() => fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)))
const repository = computed(() => repositoryDetail.value || fallbackRepository.value || fallbackRepositories[0])

const fallbackDiscussions = [
  {
    id: 'discussion-1',
    title: 'How are people wiring memory into this repository?',
    body: 'I am comparing persistent memory options and would like to hear what others are using with this stack.',
    status: 'ACTIVE',
    createdAt: '2026-06-12T09:30:00Z',
  },
  {
    id: 'discussion-2',
    title: 'Release notes worth watching',
    body: 'The latest branch changed the runtime adapter layer. Has anyone tested migration from the older config?',
    status: 'ACTIVE',
    createdAt: '2026-06-10T11:00:00Z',
  },
]

const discussion = computed(() => (
  discussions.value.find((item) => String(item.id) === String(discussionId.value)) ||
  fallbackDiscussions.find((item) => String(item.id) === String(discussionId.value)) ||
  fallbackDiscussions[0]
))
const discussionList = computed(() => discussions.value.length ? discussions.value : fallbackDiscussions)
const discussionIndex = computed(() => discussionList.value.findIndex((item) => String(item.id) === String(discussion.value.id)))
const previousDiscussion = computed(() => discussionIndex.value > 0 ? discussionList.value[discussionIndex.value - 1] : null)
const nextDiscussion = computed(() => (
  discussionIndex.value >= 0 && discussionIndex.value < discussionList.value.length - 1
    ? discussionList.value[discussionIndex.value + 1]
    : null
))

function avatarLabel(name) {
  return (name || 'AH').slice(0, 2).toUpperCase()
}

async function loadRepository() {
  try {
    repositoryDetail.value = await repositoryApi.detail(repositoryId.value)
  } catch {
    repositoryDetail.value = fallbackRepository.value || fallbackRepositories[0]
  }
}

async function loadDiscussions() {
  loading.value = true
  try {
    const data = await discussionApi.list(repositoryId.value)
    discussions.value = Array.isArray(data) && data.length ? data : fallbackDiscussions
  } catch {
    discussions.value = fallbackDiscussions
  } finally {
    loading.value = false
  }
}

async function loadComments() {
  try {
    const data = await discussionApi.listComments(repositoryId.value, discussionId.value)
    comments.value = Array.isArray(data) ? data : []
  } catch {
    comments.value = []
  }
}

async function loadLike() {
  if (!isAuthenticated.value) {
    liked.value = false
    likeCount.value = 0
    return
  }

  try {
    const data = await discussionApi.like(repositoryId.value, discussionId.value)
    liked.value = Boolean(data?.liked)
    likeCount.value = Number(data?.likeCount || 0)
  } catch {
    liked.value = false
    likeCount.value = 0
  }
}

async function loadPage() {
  await Promise.all([loadRepository(), loadDiscussions()])
  await Promise.all([loadComments(), loadLike()])
}

async function toggleLike() {
  if (!isAuthenticated.value) {
    error.value = '로그인 후 좋아요를 사용할 수 있습니다.'
    return
  }

  try {
    const data = await discussionApi.toggleLike(repositoryId.value, discussionId.value)
    liked.value = Boolean(data?.liked)
    likeCount.value = Number(data?.likeCount || 0)
    error.value = ''
  } catch (err) {
    error.value = err.message || '좋아요 처리에 실패했습니다.'
  }
}

async function submitComment() {
  if (!isAuthenticated.value) {
    error.value = '로그인 후 댓글을 작성할 수 있습니다.'
    return
  }

  if (!form.body.trim()) {
    error.value = '댓글 내용을 입력해주세요.'
    return
  }

  try {
    const comment = await discussionApi.createComment(repositoryId.value, discussionId.value, { body: form.body.trim() })
    comments.value = [...comments.value, comment]
    form.body = ''
    error.value = ''
  } catch (err) {
    error.value = err.message || '댓글 작성에 실패했습니다.'
  }
}

watch([repositoryId, discussionId], loadPage)
onMounted(loadPage)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <RouterLink class="back-link" :to="`/repositories/${repositoryId}/discussions`">
        <ArrowLeft :size="18" />
        Back to discussions
      </RouterLink>

      <article class="discussion-article">
        <header class="discussion-article-header">
          <span class="trend-card-label">{{ repository.name }} discussion</span>
          <h1>{{ discussion.title }}</h1>
          <div class="discussion-meta">
            <span class="inline-author">
              <img v-if="discussion.authorProfileImageUrl" :src="discussion.authorProfileImageUrl" :alt="`${discussion.author || 'User'} profile`" />
              <span v-else>{{ avatarLabel(discussion.author) }}</span>
              {{ discussion.author || 'AgentHub user' }}
            </span>
            <span>{{ loading ? 'Loading...' : discussion.status || 'ACTIVE' }}</span>
            <span>{{ discussion.createdAt?.slice(0, 10) || 'Today' }}</span>
          </div>
        </header>

        <div class="discussion-body">
          <p>{{ discussion.body }}</p>
          <img
            v-if="discussion.imageUrl"
            class="post-detail-image"
            :src="discussion.imageUrl"
            :alt="`${discussion.title} attachment`"
          />
        </div>

        <section class="article-support">
          <RouterLink
            v-if="previousDiscussion"
            class="article-neighbor-action previous"
            :to="`/repositories/${repositoryId}/discussions/${previousDiscussion.id}`"
          >
            <span>Previous</span>
            <strong>{{ previousDiscussion.title }}</strong>
          </RouterLink>
          <div v-else class="article-neighbor-action previous disabled">
            <span>Previous</span>
            <strong>No previous discussion</strong>
          </div>

          <div class="article-like-zone">
            <button class="like-button" :class="{ active: liked }" type="button" @click="toggleLike">
              <ThumbsUp :size="20" />
              <span>{{ likeCount }}</span>
            </button>
          </div>

          <RouterLink
            v-if="nextDiscussion"
            class="article-neighbor-action next"
            :to="`/repositories/${repositoryId}/discussions/${nextDiscussion.id}`"
          >
            <span>Next</span>
            <strong>{{ nextDiscussion.title }}</strong>
          </RouterLink>
          <div v-else class="article-neighbor-action next disabled">
            <span>Next</span>
            <strong>No next discussion</strong>
          </div>
        </section>

        <section class="comment-panel">
          <div class="section-title compact-title">
            <h2>Comments</h2>
            <span class="muted-copy">{{ comments.length }} replies</span>
          </div>

          <div class="comment-list">
            <article v-for="comment in comments" :key="comment.id" class="comment-card">
              <div class="comment-avatar" aria-hidden="true">
                <img v-if="comment.authorProfileImageUrl" :src="comment.authorProfileImageUrl" :alt="`${comment.author || 'User'} profile`" />
                <span v-else>{{ avatarLabel(comment.author) }}</span>
              </div>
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
