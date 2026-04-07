import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/pages/Home.vue')
    },
    {
      path: '/detail/:id',
      name: 'detail',
      component: () => import('@/pages/Detail.vue')
    },
    {
      path: '/checkin/:id',
      name: 'checkin',
      component: () => import('@/pages/CheckIn.vue')
    },
    {
      path: '/share',
      name: 'share',
      component: () => import('@/pages/Share.vue')
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/pages/Profile.vue')
    }
  ]
})

export default router
