<script setup>
import { Bell, Search, Settings } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi, clearSession, currentUser, isAuthenticated, notificationApi } from '@/lib/api'
import BrandMark from './BrandMark.vue'

const router = useRouter()
const search = ref('')
const unreadCount = ref(0)

const userInitial = computed(() => currentUser.value?.nickname?.slice(0, 1) || 'A')

async function loadUnreadCount() {
  if (!isAuthenticated.value) return

  try {
    const data = await notificationApi.unreadCount()
    unreadCount.value = data?.count || 0
  } catch {
    unreadCount.value = 0
  }
}

async function logout() {
  try {
    await authApi.logout()
  } finally {
    clearSession()
    router.push('/login')
  }
}

function submitSearch() {
  router.push({
    path: '/trending',
    query: search.value ? { q: search.value } : {},
  })
}

onMounted(loadUnreadCount)
</script>

<template>
  <header class="site-header">
    <div class="nav-cluster">
      <BrandMark />

      <nav class="primary-nav" aria-label="Primary navigation">
        <RouterLink to="/trending">Trending</RouterLink>
        <RouterLink to="/radar">Radar</RouterLink>
        <RouterLink to="/community">Community</RouterLink>
      </nav>
    </div>

    <form class="top-search" @submit.prevent="submitSearch">
      <Search :size="18" />
      <input v-model="search" type="search" placeholder="Search" aria-label="Search repositories" />
    </form>

    <div class="header-actions">
      <RouterLink class="icon-button" to="/radar" aria-label="Notifications">
        <Bell :size="21" />
        <span v-if="unreadCount" class="badge">{{ unreadCount }}</span>
      </RouterLink>
      <button class="icon-button" type="button" aria-label="Settings">
        <Settings :size="22" />
      </button>
      <button v-if="isAuthenticated" class="avatar" type="button" @click="logout">
        {{ userInitial }}
      </button>
      <RouterLink v-else class="nav-cta" to="/login">Sign in</RouterLink>
    </div>
  </header>
</template>
