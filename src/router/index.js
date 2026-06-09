import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CommunityView from '../views/CommunityView.vue'
import LoginView from '../views/LoginView.vue'
import RadarView from '../views/RadarView.vue'
import SignupView from '../views/SignupView.vue'
import TrendingView from '../views/TrendingView.vue'
import { isAuthenticated } from '@/lib/api'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/signup', name: 'signup', component: SignupView, meta: { guestOnly: true } },
    { path: '/trending', name: 'trending', component: TrendingView },
    { path: '/radar', name: 'radar', component: RadarView },
    { path: '/community', name: 'community', component: CommunityView },
    { path: '/about', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (to.meta.guestOnly && isAuthenticated.value) {
    return '/'
  }

  return true
})

export default router
