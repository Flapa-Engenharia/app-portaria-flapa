cat > /mnt/user-data/outputs/router-index.js << 'ENDFILE'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { requiresGuest: true }
  },
  {
    path: '/',
    redirect: '/dashboard'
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
    path: '/colaboradores',
    name: 'Colaboradores',
    component: () => import('@/views/ColaboradoresView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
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
    path: '/veiculos',
    name: 'Veiculos',
    component: () => import('@/views/VeiculosView.vue'),
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  if (!authStore.initialized) {
    await authStore.initialize()
  }

  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
    return
  }

  if (requiresGuest && authStore.isAuthenticated) {
    next('/dashboard')
    return
  }

  if (requiresAdmin && !authStore.isAdmin) {
    alert('Você não tem permissão para acessar esta página')
    next('/dashboard')
    return
  }

  next()
})

export default router
ENDFILE
echo "router criado!"