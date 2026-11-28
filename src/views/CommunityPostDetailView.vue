<script setup>
import { ArrowLeft, Pencil, Send, ThumbsUp, Trash2 } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import ReportButton from '@/components/ReportButton.vue'
import { communityApi, currentUser, isAuthenticated } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const posts = ref([])
const comments = ref([])
const error = ref('')
const liked = ref(false)
const likeCount = ref(0)
const form = reactive({ body: '' })

const postId = computed(() => route.params.postId)
const post = computed(
  () => posts.value.find((item) => String(item.id) === String(postId.value)) || null,
)
const postIndex = computed(() =>
  posts.value.findIndex((item) => String(item.id) === String(post.value?.id)),
)
const previousPost = computed(() => (postIndex.value > 0 ? posts.value[postIndex.value - 1] : null))
const nextPost = computed(() =>
  postIndex.value >= 0 && postIndex.value < posts.value.length - 1
    ? posts.value[postIndex.value + 1]
    : null,
)
const isOwnPost = computed(() =>
  Boolean(
    currentUser.value?.id &&
    post.value?.userId &&
    String(currentUser.value.id) === String(post.value.userId),
  ),
)

function avatarLabel(name) {
  return (name || 'AH').slice(0, 2).toUpperCase()
}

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

async function loadPage() {
  if (!isAuthenticated.value) return
  await loadPosts()
  await Promise.all([loadComments(), loadLike()])
}

async function loadComments() {
  try {
    const data = await communityApi.listComments(postId.value)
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
    const data = await communityApi.like(postId.value)
    liked.value = Boolean(data?.liked)
    likeCount.value = Number(data?.likeCount || 0)
  } catch {
    liked.value = false
    likeCount.value = 0
  }
}

async function toggleLike() {
  if (!isAuthenticated.value) {
    error.value = '로그인 후 좋아요를 사용할 수 있습니다.'
    return
  }

  try {
    const data = await communityApi.toggleLike(postId.value)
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
    const comment = await communityApi.createComment(postId.value, { body: form.body.trim() })
    comments.value = [...comments.value, comment]
    form.body = ''
    error.value = ''
  } catch (err) {
    error.value = err.message || '댓글 작성에 실패했습니다.'
  }
}

async function deletePost() {
  if (!isOwnPost.value || !post.value) return
  if (!window.confirm('게시글을 삭제할까요?')) return

  try {
    await communityApi.deletePost(post.value.id)
    router.push('/community')
  } catch (err) {
    error.value = err.message || '게시글 삭제에 실패했습니다.'
  }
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

      <section v-if="!isAuthenticated" class="login-required-state">
        <ThumbsUp :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>게시글을 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <section v-else-if="loading" class="empty-state">
        <h2>게시글을 불러오는 중입니다.</h2>
      </section>

      <section v-else-if="!post" class="empty-state">
        <h2>게시글을 찾을 수 없습니다</h2>
        <p>{{ error || '삭제되었거나 접근할 수 없는 게시글입니다.' }}</p>
        <RouterLink class="mini-button accent" to="/community">Back to community</RouterLink>
      </section>

      <article v-else class="discussion-article community-article">
        <header class="discussion-article-header">
          <span class="trend-card-label">Community post</span>
          <h1>{{ post.title }}</h1>
          <div class="discussion-meta">
            <div class="post-meta-main">
              <span class="inline-author">
                <img
                  v-if="post.authorProfileImageUrl"
                  :src="post.authorProfileImageUrl"
                  :alt="`${post.author || 'User'} profile`"
                />
                <span v-else>{{ avatarLabel(post.author) }}</span>
                {{ post.author || 'AgentHub user' }}
              </span>
              <span>{{ post.createdAt?.slice(0, 10) || 'Today' }}</span>
            </div>
            <div v-if="isOwnPost" class="post-owner-actions">
              <RouterLink class="post-inline-action" :to="`/community/${post.id}/edit`">
                <Pencil :size="15" />
                수정
              </RouterLink>
              <button class="post-inline-action danger" type="button" @click="deletePost">
                <Trash2 :size="15" />
                삭제
              </button>
            </div>
          </div>
        </header>

        <div class="discussion-body">
          <p>{{ post.body }}</p>
          <img
            v-if="post.imageUrl"
            class="post-detail-image"
            :src="post.imageUrl"
            :alt="`${post.title} attachment`"
          />
        </div>

        <section class="article-support">
          <RouterLink
            v-if="previousPost"
            class="article-neighbor-action previous"
            :to="`/community/${previousPost.id}`"
          >
            <span>Previous</span>
            <strong>{{ previousPost.title }}</strong>
          </RouterLink>
          <div v-else class="article-neighbor-action previous disabled">
            <span>Previous</span>
            <strong>No previous post</strong>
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
            v-if="nextPost"
            class="article-neighbor-action next"
            :to="`/community/${nextPost.id}`"
          >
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
            <div class="comment-title-actions">
              <ReportButton target-type="POST" :target-id="post.id" label="신고" />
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
                    target-type="POST_COMMENT"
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
    </main>
  </PublicLayout>
</template>
