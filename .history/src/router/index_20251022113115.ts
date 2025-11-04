import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue')
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/DashboardView.vue')
  },
  {
  path: '/portaria',
  name: 'Portaria',
  component: () => import('@/views/PortariaView.vue'),
}

]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router