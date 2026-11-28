import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CommunityPostDetailView from '../views/CommunityPostDetailView.vue'
import CommunityView from '../views/CommunityView.vue'
import CommunityWriteView from '../views/CommunityWriteView.vue'
import LoginView from '../views/LoginView.vue'
import NotificationsView from '../views/NotificationsView.vue'
import OAuthCallbackView from '../views/OAuthCallbackView.vue'
import RepositoryDiscussionDetailView from '../views/RepositoryDiscussionDetailView.vue'
import RepositoryDiscussionWriteView from '../views/RepositoryDiscussionWriteView.vue'
import RepositoryDiscussionsView from '../views/RepositoryDiscussionsView.vue'
import RepositoryDetailView from '../views/RepositoryDetailView.vue'
import SearchView from '../views/SearchView.vue'
import SignupView from '../views/SignupView.vue'
import TrendingView from '../views/TrendingView.vue'
import WatchlistView from '../views/WatchlistView.vue'
import WeeklyRadarView from '../views/WeeklyRadarView.vue'
import MyPageView from '../views/MyPageView.vue'
import MyPageEditView from '../views/MyPageEditView.vue'
import { isAuthenticated } from '@/lib/api'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/signup', name: 'signup', component: SignupView, meta: { guestOnly: true } },
    { path: '/oauth/callback', name: 'oauth-callback', component: OAuthCallbackView },
    { path: '/search', name: 'search', component: SearchView },
    { path: '/trending', name: 'trending', component: TrendingView },
    { path: '/repositories/:id', name: 'repository-detail', component: RepositoryDetailView },
    {
      path: '/repositories/:id/discussions',
      name: 'repository-discussions',
      component: RepositoryDiscussionsView,
    },
    {
      path: '/repositories/:id/discussions/new',
      name: 'repository-discussion-write',
      component: RepositoryDiscussionWriteView,
    },
    {
      path: '/repositories/:id/discussions/:discussionId',
      name: 'repository-discussion-detail',
      component: RepositoryDiscussionDetailView,
    },
    { path: '/radar', redirect: '/weeklyreport' },
    { path: '/notifications', name: 'notifications', component: NotificationsView },
    { path: '/mypage', name: 'mypage', component: MyPageView, meta: { requiresAuth: true } },
    {
      path: '/mypage/edit',
      name: 'mypage-edit',
      component: MyPageEditView,
      meta: { requiresAuth: true },
    },
    { path: '/weekly-radar', redirect: '/weeklyreport' },
    { path: '/weeklyreport', name: 'weeklyreport', component: WeeklyRadarView },
    { path: '/watchlist', name: 'watchlist', component: WatchlistView },
    { path: '/community', name: 'community', component: CommunityView },
    { path: '/community/new', name: 'community-write', component: CommunityWriteView },
    { path: '/community/:postId/edit', name: 'community-edit', component: CommunityWriteView },
    { path: '/community/:postId', name: 'community-detail', component: CommunityPostDetailView },
    { path: '/about', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !isAuthenticated.value) {
    return '/login'
  }

  if (to.meta.guestOnly && isAuthenticated.value) {
    return '/'
  }

  return true
})

export default router
