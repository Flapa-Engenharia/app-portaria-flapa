import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'

// 🔹 Todas as rotas do sistema
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/DashboardView.vue'),
  },
  {
    path: '/portaria',
    name: 'Portaria',
    component: () => import('@/views/PortariaView.vue'),
  },
  {
    path: '/visitantes',
    name: 'Visitantes',
    component: () => import('@/views/VisitantesView.vue'),
  },
  {
    path: '/entregas',
    name: 'Entregas',
    component: () => import('@/views/EntregasView.vue'),
  },
  {
    path: '/colaboradores',
    name: 'Colaboradores',
    component: () => import('@/views/ColaboradoresView.vue'),
  },
  {
    path: '/veiculos',
    name: 'Veiculos',
    component: () => import('@/views/VeiculosView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
