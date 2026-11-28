<script setup>
import { BellRing, CheckCheck } from '@lucide/vue'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, notificationApi } from '@/lib/api'

const router = useRouter()
const count = ref(0)
const notifications = ref([])
const loading = ref(true)
const error = ref('')
const openingId = ref(null)

async function loadNotifications() {
  if (!isAuthenticated.value) {
    loading.value = false
    return
  }

  try {
    const [countData, listData] = await Promise.all([
      notificationApi.unreadCount(),
      notificationApi.list({ page: 1, limit: 20 }),
    ])
    count.value = countData?.count || 0
    notifications.value = listData?.items || []
  } catch (requestError) {
    error.value = requestError.message || '알림을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function openNotification(item) {
  if (openingId.value) return
  openingId.value = item.id

  try {
    if (!item.read) {
      const updated = await notificationApi.markRead(item.id)
      Object.assign(item, updated)
      count.value = Math.max(0, count.value - 1)
      window.dispatchEvent(new Event('agenthub:notifications-updated'))
    }
    await router.push(`/repositories/${item.repositoryId}`)
  } catch (requestError) {
    error.value = requestError.message || '알림을 처리하지 못했습니다.'
  } finally {
    openingId.value = null
  }
}

async function markAllRead() {
  if (!count.value) return
  try {
    await notificationApi.markAllRead()
    notifications.value.forEach((item) => {
      item.read = true
    })
    count.value = 0
    window.dispatchEvent(new Event('agenthub:notifications-updated'))
  } catch (requestError) {
    error.value = requestError.message || '알림을 처리하지 못했습니다.'
  }
}

function typeLabel(type) {
  return (
    {
      README_CHANGED: 'README',
      METADATA_CHANGED: 'Repository',
      ANALYSIS_COMPLETED: 'Analysis',
    }[type] ||
    type?.replaceAll('_', ' ') ||
    'Update'
  )
}

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

onMounted(loadNotifications)
</script>

<template>
  <PublicLayout>
    <main class="page-shell">
      <section class="notification-panel">
        <div class="section-title notification-heading">
          <h2><CheckCheck :size="22" /> 최근 알림</h2>
          <div class="notification-actions">
            <span class="hero-stat compact-stat">
              <BellRing :size="18" />
              <strong>{{ count }}</strong>
              <span>읽지 않음</span>
            </span>
            <button v-if="count" class="mark-all-button" type="button" @click="markAllRead">
              모두 읽음
            </button>
          </div>
        </div>

        <p v-if="error" class="form-error">{{ error }}</p>
        <p v-if="loading" class="empty-state">알림을 불러오는 중입니다.</p>
        <p v-else-if="!notifications.length" class="empty-state">새로운 알림이 없습니다.</p>

        <div v-else class="notification-list">
          <button
            v-for="item in notifications"
            :key="item.id"
            class="notification-row notification-button"
            :class="{ 'is-unread': !item.read }"
            type="button"
            :disabled="openingId === item.id"
            @click="openNotification(item)"
          >
            <span class="notification-dot" :class="{ unread: !item.read }"></span>
            <span class="notification-copy">
              <span class="notification-title-line">
                <strong>{{ item.repositoryFullName }}</strong>
                <span class="tag">{{ typeLabel(item.type) }}</span>
              </span>
              <span class="notification-message">{{ item.message }}</span>
              <span class="notification-date">{{ formatDate(item.createdAt) }}</span>
            </span>
            <span class="notification-status">{{ item.read ? '읽음' : '새 알림' }}</span>
          </button>
        </div>
      </section>
    </main>
  </PublicLayout>
</template>
