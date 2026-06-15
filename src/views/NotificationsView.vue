<script setup>
import { BellRing, CheckCheck } from '@lucide/vue'
import { onMounted, ref } from 'vue'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { isAuthenticated, notificationApi } from '@/lib/api'

const count = ref(0)
const notifications = ref([])

const fallbackNotifications = [
  {
    id: 'note-1',
    repositoryFullName: 'frontier-labs/agentic-swarm',
    type: 'sync',
    message: 'Repository growth crossed the weekly breakout threshold.',
    read: false,
    createdAt: '2026-06-08T07:00:00Z',
  },
  {
    id: 'note-2',
    repositoryFullName: 'edge-ai/lite-rag',
    type: 'analysis',
    message: 'New README summary generated from the latest release branch.',
    read: true,
    createdAt: '2026-06-08T03:20:00Z',
  },
]

async function loadNotifications() {
  if (!isAuthenticated.value) {
    notifications.value = fallbackNotifications
    count.value = 2
    return
  }

  try {
    const [countData, listData] = await Promise.all([
      notificationApi.unreadCount(),
      notificationApi.list({ page: 1, limit: 10 }),
    ])
    count.value = countData?.count || 0
    notifications.value = listData?.items?.length ? listData.items : fallbackNotifications
  } catch {
    notifications.value = fallbackNotifications
    count.value = 2
  }
}

onMounted(loadNotifications)
</script>

<template>
  <PublicLayout>
    <main class="page-shell">
      <section class="page-hero compact-hero">
        <div>
          <p class="section-kicker">Notifications</p>
          <h1>Repository alerts and analysis updates</h1>
        </div>
        <div class="hero-stat">
          <BellRing :size="20" />
          <strong>{{ count }}</strong>
          <span>Unread alerts</span>
        </div>
      </section>

      <section class="notification-panel">
        <div class="section-title">
          <h2><CheckCheck :size="22" /> Recent notifications</h2>
        </div>

        <div class="notification-list">
          <article v-for="item in notifications" :key="item.id" class="notification-row">
            <div class="notification-dot" :class="{ unread: !item.read }"></div>
            <div>
              <strong>{{ item.repositoryFullName }}</strong>
              <p>{{ item.message }}</p>
            </div>
            <span>{{ item.read ? 'Read' : 'Unread' }}</span>
          </article>
        </div>
      </section>
    </main>
  </PublicLayout>
</template>
