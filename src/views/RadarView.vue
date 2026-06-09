<script setup>
import { BellRing, ChartLine, CheckCheck, Radar } from '@lucide/vue'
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
    message: 'Repository velocity crossed the weekly breakout threshold.',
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
          <p class="section-kicker">Signal desk</p>
          <h1>Radar on sync activity, alerts, and momentum shifts</h1>
        </div>
        <div class="hero-stat">
          <BellRing :size="20" />
          <strong>{{ count }}</strong>
          <span>Unread alerts</span>
        </div>
      </section>

      <section class="radar-grid">
        <article class="brief-card tall">
          <h2><Radar :size="22" /> Ecosystem pulse</h2>
          <div class="pulse-item">
            <strong>Inference runtimes</strong>
            <span>Rust and local-first serving repos are accelerating faster than hosted stacks.</span>
          </div>
          <div class="pulse-item">
            <strong>Agent orchestration</strong>
            <span>Smaller modular frameworks are gaining traction over monolithic toolkits.</span>
          </div>
          <div class="pulse-item">
            <strong>Dataset tooling</strong>
            <span>Synthetic labeling pipelines are seeing renewed interest after multimodal releases.</span>
          </div>
        </article>

        <article class="brief-card tall chart-card">
          <h2><ChartLine :size="22" /> Velocity snapshot</h2>
          <div class="chart-surface">
            <div class="bar" style="height: 54%"></div>
            <div class="bar" style="height: 70%"></div>
            <div class="bar" style="height: 60%"></div>
            <div class="bar" style="height: 88%"></div>
            <div class="bar" style="height: 96%"></div>
            <div class="bar" style="height: 78%"></div>
          </div>
          <p>Rolling 7-day growth index across tracked repositories.</p>
        </article>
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
