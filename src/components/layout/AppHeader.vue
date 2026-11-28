<script setup>
import { Bell, LogOut, Moon, Search, Sun } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi, clearSession, currentUser, isAuthenticated, notificationApi } from '@/lib/api'
import BrandMark from './BrandMark.vue'

const router = useRouter()
const route = useRoute()
const search = ref('')
const unreadCount = ref(0)
const theme = ref(localStorage.getItem('agenthubTheme') || 'dark')

const userInitial = computed(() => currentUser.value?.nickname?.slice(0, 1) || 'A')
const isLightTheme = computed(() => theme.value === 'light')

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
  const keyword = search.value.trim()
  router.push({
    path: '/search',
    query: keyword ? { q: keyword } : {},
  })
}

function applyTheme(nextTheme) {
  theme.value = nextTheme
  document.documentElement.dataset.theme = nextTheme
  localStorage.setItem('agenthubTheme', nextTheme)
}

function toggleTheme() {
  applyTheme(isLightTheme.value ? 'dark' : 'light')
}

onMounted(() => {
  applyTheme(theme.value)
  search.value = typeof route.query.q === 'string' ? route.query.q : ''
  loadUnreadCount()
  window.addEventListener('agenthub:notifications-updated', loadUnreadCount)
})

onBeforeUnmount(() => {
  window.removeEventListener('agenthub:notifications-updated', loadUnreadCount)
})
</script>

<template>
  <header class="site-header">
    <div class="nav-cluster">
      <BrandMark />

      <nav class="primary-nav" aria-label="Primary navigation">
        <RouterLink to="/trending">Trending</RouterLink>
        <RouterLink to="/weeklyreport">Weekly</RouterLink>
        <RouterLink to="/watchlist">Watchlist</RouterLink>
        <RouterLink to="/community">Community</RouterLink>
      </nav>
    </div>

    <form class="top-search" @submit.prevent="submitSearch">
      <Search :size="18" />
      <input v-model="search" type="search" placeholder="검색" aria-label="레포 검색" />
    </form>

    <div class="header-actions">
      <RouterLink class="icon-button" to="/notifications" aria-label="Notifications">
        <Bell :size="21" />
        <span v-if="unreadCount" class="badge">{{ unreadCount }}</span>
      </RouterLink>
      <button
        class="icon-button"
        type="button"
        :aria-label="isLightTheme ? 'Use dark mode' : 'Use light mode'"
        @click="toggleTheme"
      >
        <Moon v-if="isLightTheme" :size="21" />
        <Sun v-else :size="21" />
      </button>
      <template v-if="isAuthenticated">
        <RouterLink
          class="avatar"
          to="/mypage"
          aria-label="My page"
          :title="currentUser?.nickname || currentUser?.email || 'User'"
        >
          <img
            v-if="currentUser?.profileImageUrl"
            :src="currentUser.profileImageUrl"
            :alt="currentUser?.nickname || 'Profile'"
          />
          <span v-else>{{ userInitial }}</span>
        </RouterLink>
        <button class="nav-cta logout-button" type="button" @click="logout">
          <LogOut :size="16" />
          로그아웃
        </button>
      </template>
      <RouterLink v-else class="nav-cta" to="/login">로그인</RouterLink>
    </div>
  </header>
</template>
