import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CommunityView from '../views/CommunityView.vue'
import LoginView from '../views/LoginView.vue'
import NotificationsView from '../views/NotificationsView.vue'
import RadarView from '../views/RadarView.vue'
import RepositoryDetailView from '../views/RepositoryDetailView.vue'
import SignupView from '../views/SignupView.vue'
import TrendingView from '../views/TrendingView.vue'
import WeeklyRadarView from '../views/WeeklyRadarView.vue'
import { isAuthenticated } from '@/lib/api'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/signup', name: 'signup', component: SignupView, meta: { guestOnly: true } },
    { path: '/trending', name: 'trending', component: TrendingView },
    { path: '/repositories/:id', name: 'repository-detail', component: RepositoryDetailView },
    { path: '/radar', name: 'radar', component: RadarView },
    { path: '/notifications', name: 'notifications', component: NotificationsView },
    { path: '/weekly-radar', name: 'weekly-radar', component: WeeklyRadarView },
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
