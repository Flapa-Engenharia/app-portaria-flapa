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
    path: '/relatorios',
    name: 'Relatorios',
    component: () => import('@/views/RelatorioOperacionalView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/meu-perfil',
    name: 'MeuPerfil',
    component: () => import('@/views/MeuPerfilView.vue'),
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL), // ← ADICIONE ISSO AQUI!
  routes,
})

export default router