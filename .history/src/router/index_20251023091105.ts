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
    meta: { requiresGuest: true } // ← Só acessa se NÃO estiver logado
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/portaria',
    name: 'Portaria',
    component: () => import('@/views/PortariaView.vue'),
    meta: { requiresAuth: true } // ← Precisa estar logado
  },
  {
    path: '/visitantes',
    name: 'Visitantes',
    component: () => import('@/views/VisitantesView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/entregas',
    name: 'Entregas',
    component: () => import('@/views/EntregasView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/colaboradores',
    name: 'Colaboradores',
    component: () => import('@/views/ColaboradoresView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/veiculos',
    name: 'Veiculos',
    component: () => import('@/views/VeiculosView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/meu-dashboard',
    name: 'MeuDashboard',
    component: () => import('@/views/MeuDashboardView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/minhas-entregas',
    name: 'MinhasEntregas',
    component: () => import('@/views/MinhasEntregasView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/meus-visitantes',
    name: 'MeusVisitantes',
    component: () => import('@/views/MeusVisitantesView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/meus-veiculos',
    name: 'MeusVeiculos',
    component: () => import('@/views/MeusVeiculosView.vue'),
    meta: { requiresAuth: true }
  },
  {
    pa