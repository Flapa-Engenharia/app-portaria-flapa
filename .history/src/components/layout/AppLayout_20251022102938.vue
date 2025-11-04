cat > /mnt/user-data/outputs/AppLayout.vue << 'ENDFILE'
<template>
  <div class="app-layout">
    <!-- Sidebar -->
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed }">
      <div class="sidebar-header">
        <div class="logo">
          <span class="logo-icon">🏢</span>
          <span v-if="!sidebarCollapsed" class="logo-text">Portaria</span>
        </div>
        <button @click="toggleSidebar" class="toggle-btn">
          {{ sidebarCollapsed ? '→' : '←' }}
        </button>
      </div>

      <nav class="sidebar-nav">
        <router-link to="/dashboard" class="nav-item">
          <span class="nav-icon">📊</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Dashboard</span>
        </router-link>

        <router-link to="/portaria" class="nav-item">
          <span class="nav-icon">🚪</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Portaria</span>
        </router-link>

        <router-link to="/visitantes" class="nav-item">
          <span class="nav-icon">👥</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Visitantes</span>
        </router-link>

        <router-link to="/entregas" class="nav-item">
          <span class="nav-icon">📦</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Entregas</span>
        </router-link>

        <router-link to="/veiculos" class="nav-item">
          <span class="nav-icon">🚗</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Veículos</span>
        </router-link>

        <router-link v-if="authStore.isAdmin" to="/colaboradores" class="nav-item">
          <span class="nav-icon">👔</span>
          <span v-if="!sidebarCollapsed" class="nav-label">Colaboradores</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <div v-if="!sidebarCollapsed" class="user-info">
          <div class="user-avatar">{{ userInitials }}</div>
          <div class="user-details">
            <div class="user-name">{{ authStore.userName }}</div>
            <div class="user-role">{{ userRole }}</div>
          </div>
        </div>
        <button @click="handleLogout" class="logout-btn">
          <span class="nav-icon">🚪</span>
          <span v-if="!sidebarCollapsed">Sair</span>
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="main-content">
      <header class="topbar">
        <h2 class="page-title">{{ pageTitle }}</h2>
        <div class="topbar-actions">
          <span class="date">{{ currentDate }}</span>
        </div>
      </header>

      <main class="content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const sidebarCollapsed = ref(false)

const userInitials = computed(() => {
  const name = authStore.userName
  return name.substring(0, 2).toUpperCase()
})

const userRole = computed(() => {
  if (authStore.isAdmin) return 'Administrador'
  if (authStore.isPorteiro) return 'Porteiro'
  return 'Colaborador'
})

const pageTitle = computed(() => {
  const titles = {
    'Dashboard': 'Dashboard',
    'Portaria': 'Portaria',
    'Colaboradores': 'Colaboradores',
    'Visitantes': 'Visitantes',
    'Entregas': 'Entregas',
    'Veiculos': 'Veículos'
  }
  return titles[route.name] || 'Sistema de Portaria'
})

const currentDate = computed(() => {
  return new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })
})

const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

const handleLogout = async () => {
  if (confirm('Deseja realmente sair?')) {
    await authStore.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background: #f5f5f5;
}

.sidebar {
  width: 260px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
  transition: width 0.3s;
  position: fixed;
  height: 100vh;
  z-index: 100;
}

.sidebar.collapsed {
  width: 70px;
}

.sidebar-header {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  font-size: 20px;
  font-weight: 600;
}

.toggle-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
}

.toggle-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.sidebar-nav {
  flex: 1;
  padding: 20px 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  transition: all 0.2s;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.router-link-active {
  background: rgba(52, 152, 219, 0.2);
  color: white;
  border-left: 3px solid #3498db;
}

.nav-icon {
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.nav-label {
  font-size: 15px;
  white-space: nowrap;
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #3498db;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.user-details {
  flex: 1;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
}

.user-role {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.logout-btn {
  width: 100%;
  padding: 12px;
  background: rgba(231, 76, 60, 0.2);
  border: none;
  color: white;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
}

.logout-btn:hover {
  background: rgba(231, 76, 60, 0.3);
}

.main-content {
  flex: 1;
  margin-left: 260px;
  transition: margin-left 0.3s;
  display: flex;
  flex-direction: column;
}

.sidebar.collapsed + .main-content {
  margin-left: 70px;
}

.topbar {
  background: white;
  padding: 20px 32px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
}

.date {
  color: #666;
  font-size: 14px;
  text-transform: capitalize;
}

.content {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .sidebar {
    width: 70px;
  }

  .sidebar .logo-text,
  .sidebar .nav-label,
  .sidebar .user-info {
    display: none;
  }

  .main-content {
    margin-left: 70px;
  }
}
</style>
ENDFILE
echo "AppLayout.vue criado!"