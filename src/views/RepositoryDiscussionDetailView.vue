<script setup>
import { ArrowLeft, Send, ThumbsUp } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ReportButton from '@/components/ReportButton.vue'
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
const fallbackRepository = computed(() =>
  fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)),
)
const repository = computed(
  () => repositoryDetail.value || fallbackRepository.value || fallbackRepositories[0],
)

const discussion = computed(
  () => discussions.value.find((item) => String(item.id) === String(discussionId.value)) || null,
)
const discussionList = computed(() => discussions.value)
const discussionIndex = computed(() =>
  discussion.value
    ? discussionList.value.findIndex((item) => String(item.id) === String(discussion.value.id))
    : -1,
)
const previousDiscussion = computed(() =>
  discussionIndex.value > 0 ? discussionList.value[discussionIndex.value - 1] : null,
)
const nextDiscussion = computed(() =>
  discussionIndex.value >= 0 && discussionIndex.value < discussionList.value.length - 1
    ? discussionList.value[discussionIndex.value + 1]
    : null,
)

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
    discussions.value = Array.isArray(data) ? data : []
  } catch {
    discussions.value = []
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
  if (!isAuthenticated.value) return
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
    const comment = await discussionApi.createComment(repositoryId.value, discussionId.value, {
      body: form.body.trim(),
    })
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

      <section v-if="!isAuthenticated" class="login-required-state">
        <ThumbsUp :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>레포 discussion을 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <article v-else-if="discussion" class="discussion-article">
        <header class="discussion-article-header">
          <span class="trend-card-label">{{ repository.name }} discussion</span>
          <h1>{{ discussion.title }}</h1>
          <div class="discussion-meta">
            <span class="inline-author">
              <img
                v-if="discussion.authorProfileImageUrl"
                :src="discussion.authorProfileImageUrl"
                :alt="`${discussion.author || 'User'} profile`"
              />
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
            <button
              class="like-button"
              :class="{ active: liked }"
              type="button"
              @click="toggleLike"
            >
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
            <div class="comment-title-actions">
              <ReportButton target-type="DISCUSSION" :target-id="discussion.id" label="신고" />
              <span class="muted-copy">{{ comments.length }} replies</span>
            </div>
          </div>

          <div class="comment-list">
            <article v-for="comment in comments" :key="comment.id" class="comment-card">
              <div class="comment-avatar" aria-hidden="true">
                <img
                  v-if="comment.authorProfileImageUrl"
                  :src="comment.authorProfileImageUrl"
                  :alt="`${comment.author || 'User'} profile`"
                />
                <span v-else>{{ avatarLabel(comment.author) }}</span>
              </div>
              <div class="comment-content">
                <div class="comment-meta">
                  <strong>{{ comment.author }}</strong>
                  <span>{{ comment.createdAt?.slice(0, 10) || 'Today' }}</span>
                  <ReportButton
                    target-type="DISCUSSION_COMMENT"
                    :target-id="comment.id"
                    label="댓글 신고"
                    icon-only
                  />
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
      <article v-else class="empty-state">
        <h2>discussion을 찾을 수 없습니다</h2>
        <p>삭제되었거나 아직 생성되지 않은 discussion입니다.</p>
      </article>
    </main>
  </PublicLayout>
</template>
