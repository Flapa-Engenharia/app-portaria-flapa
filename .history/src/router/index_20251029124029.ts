import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
    meta: { requiresGuest: true }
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
    meta: { requiresAuth: true }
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
    path: '/veiculos-locados',
    name: 'VeiculosLocados',
    component: () => import('@/views/VeiculosEmpresaView.vue'),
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
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 🔒 GUARD DE AUTENTICAÇÃO COM SUPABASE
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  
  // ⏳ Aguarda o Supabase inicializar (CRÍTICO!)
  if (!authStore.initialized) {
    await authStore.initialize()
  }
  
  const isAuthenticated = authStore.isAuthenticated
  
  // Se a rota requer autenticação e NÃO está logado
  if (to.meta.requiresAuth && !isAuthenticated) {
    console.log('🚫 Acesso negado, redirecionando para login')
    next('/login')
  }
  // Se está na página de login mas JÁ está logado
  else if (to.meta.requiresGuest && isAuthenticated) {
    console.log('✅ Já autenticado, redirecionando para portaria')
    next('/portaria')
  }
  // Caso contrário, continua normalmente
  else {
    next()
  }
})

export default router