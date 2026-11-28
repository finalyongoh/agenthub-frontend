<script setup>
import { ArrowLeft, Image as ImageIcon, MessageSquarePlus } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { discussionApi, isAuthenticated, repositoryApi } from '@/lib/api'
import { fallbackRepositories } from '@/lib/mockData'

const route = useRoute()
const loading = ref(false)
const discussions = ref([])
const repositoryDetail = ref(null)

const repositoryId = computed(() => route.params.id)
const fallbackRepository = computed(() =>
  fallbackRepositories.find((repository) => String(repository.id) === String(repositoryId.value)),
)
const repository = computed(
  () => repositoryDetail.value || fallbackRepository.value || fallbackRepositories[0],
)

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

async function loadPage() {
  if (!isAuthenticated.value) return
  await Promise.all([loadRepository(), loadDiscussions()])
}

watch(repositoryId, loadPage)
onMounted(loadPage)
</script>

<template>
  <PublicLayout>
    <main class="page-shell community-shell">
      <RouterLink class="back-link" :to="`/repositories/${repositoryId}`">
        <ArrowLeft :size="18" />
        Back to repository
      </RouterLink>

      <section v-if="!isAuthenticated" class="login-required-state">
        <MessageSquarePlus :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>레포 discussion을 확인하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <template v-else>
        <section class="board-toolbar">
          <div class="section-title">
            <h2>{{ repository.name }} discussions</h2>
            <span class="muted-copy">{{
              loading ? 'Refreshing...' : `${discussions.length} entries`
            }}</span>
          </div>

          <RouterLink
            class="mini-button accent"
            :to="`/repositories/${repositoryId}/discussions/new`"
          >
            <MessageSquarePlus :size="16" />
            New discussion
          </RouterLink>
        </section>

        <section class="board-list community-post-list title-only">
          <template v-if="discussions.length">
            <RouterLink
              v-for="(discussion, index) in discussions"
              :key="discussion.id"
              class="board-row community-post-card"
              :to="`/repositories/${repositoryId}/discussions/${discussion.id}`"
            >
              <span class="board-index">{{ discussions.length - index }}</span>
              <div class="community-post-content">
                <strong>{{ discussion.title }}</strong>
                <span class="community-post-meta">
                  <span
                    >{{ discussion.author || 'AgentHub user' }} ·
                    {{ discussion.createdAt?.slice(0, 10) || 'Today' }}</span
                  >
                  <span v-if="discussion.hasImage" class="post-image-indicator"
                    ><ImageIcon :size="14" /> Image</span
                  >
                </span>
              </div>
            </RouterLink>
          </template>
          <article v-else class="empty-state">
            <h2>아직 discussion이 없습니다</h2>
            <p>이 레포에 대한 첫 discussion을 작성해보세요.</p>
          </article>
        </section>
      </template>
    </main>
  </PublicLayout>
</template>
