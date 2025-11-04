<template>
  <div class="app-layout" :class="`empresa-${empresaAtual}`">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo">
          <!-- Logo da Empresa COLORIDA -->
          <img
            v-if="empresaAtual === 'FLAPA'"
            src="https://flapa.com.br/wp-content/uploads/2022/07/logo-flapa-positiva@2x.png"
            alt="FLAPA"
            class="logo-empresa"
          />
          <img
            v-else-if="empresaAtual === 'CONCRELINE'"
            src="https://concreline.com.br/wp-content/uploads/2023/02/Concreline-Padrao-PNG.png"
            alt="CONCRELINE"
            class="logo-empresa"
          />
          <div v-else class="logo-default">
            <span class="logo-icon">🏢</span>
            <span class="logo-text">Portaria</span>
          </div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <!-- Menu Admin/Porteiro -->
        <template v-if="isAdminOrPorteiro">
          <router-link to="/dashboard" class="nav-item">
            <span class="nav-icon">📊</span>
            <span class="nav-text">Dashboard</span>
          </router-link>

          <router-link to="/portaria" class="nav-item">
            <span class="nav-icon">🚪</span>
            <span class="nav-text">Portaria</span>
          </router-link>

          <router-link to="/relatorios" class="nav-item">
            <span class="nav-icon">📋</span>
            <span class="nav-text">Relatórios</span>
          </router-link>

          <router-link to="/visitantes" class="nav-item">
            <span class="nav-icon">👥</span>
            <span class="nav-text">Visitantes</span>
          </router-link>

          <router-link to="/entregas" class="nav-item">
            <span class="nav-icon">📦</span>
            <span class="nav-text">Entregas</span>
          </router-link>

          <router-link to="/veiculos" class="nav-item">
            <span class="nav-icon">🚗</span>
            <span class="nav-text">Veículos</span>
          </router-link>

          <router-link v-if="isAdmin" to="/colaboradores" class="nav-item">
            <span class="nav-icon">👔</span>
            <span class="nav-text">Colaboradores</span>
          </router-link>
        </template>

        <!-- Menu Colaborador -->
        <template v-else>
          <router-link to="/meu-dashboard" class="nav-item">
            <span class="nav-icon">🏠</span>
            <span class="nav-text">Meu Dashboard</span>
          </router-link>

          <router-link to="/minhas-entregas" class="nav-item">
            <span class="nav-icon">📦</span>
            <span class="nav-text">Minhas Entregas</span>
          </router-link>

          <router-link to="/meus-visitantes" class="nav-item">
            <span class="nav-icon">👥</span>
            <span class="nav-text">Meus Visitantes</span>
          </router-link>

          <router-link to="/meus-veiculos" class="nav-item">
            <span class="nav-icon">🚗</span>
            <span class="nav-text">Meus Veículos</span>
          </router-link>

          <router-link to="/meu-perfil" class="nav-item">
            <span class="nav-icon">👤</span>
            <span class="nav-text">Meu Perfil</span>
          </router-link>
        </template>
      </nav>

      <!-- User Info -->
      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">
            {{ getUserInitials() }}
          </div>
          <div class="user-details">
            <div class="user-name">{{ userName }}</div>
            <div class="user-role">{{ getUserRoleLabel() }}</div>
            <div class="user-empresa">{{ empresaAtual || 'Sistema' }}</div>
          </div>
        </div>
        <button @click="handleLogout" class="logout-btn">
          <span>🚪</span>
          <span>Sair</span>
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <slot />
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const empresaAtual = ref('FLAPA')

const userName = computed(() => authStore.userName)
const userRole = computed(() => authStore.userRole)

const isAdmin = computed(() => userRole.value === 'admin')
const isPorteiro = computed(() => userRole.value === 'porteiro')
const isColaborador = computed(() => userRole.value === 'colaborador')
const isAdminOrPorteiro = computed(() => isAdmin.value || isPorteiro.value)

const getUserInitials = () => {
  if (!userName.value) return '?'
  const names = userName.value.split(' ')
  if (names.length === 1) return names[0].charAt(0).toUpperCase()
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
}

const getUserRoleLabel = () => {
  const labels = {
    admin: 'Administrador',
    porteiro: 'Porteiro',
    colaborador: 'Colaborador'
  }
  return labels[userRole.value] || 'Usuário'
}

const handleLogout = async () => {
  if (confirm('Deseja realmente sair?')) {
    await authStore.logout()
    localStorage.removeItem('empresa_selecionada')
    router.push('/login')
  }
}

onMounted(() => {
  // Carregar empresa do localStorage
  const empresaSalva = localStorage.getItem('empresa_selecionada')
  if (empresaSalva) {
    empresaAtual.value = empresaSalva
  }
})
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background: #f5f6fa;
}

.sidebar {
  width: 260px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
  left: 0;
  top: 0;
  z-index: 100;
}

/* Temas por Empresa */
.empresa-FLAPA .sidebar {
  background: linear-gradient(180deg, #1a237e 0%, #283593 100%);
}

.empresa-CONCRELINE .sidebar {
  background: linear-gradient(180deg, #01A7E9FF 0%, #0000FFFF 100%);
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ✅ LOGO COLORIDA - SEM FILTRO */
.logo-empresa {
  max-width: 180px;
  max-height: 60px;
  object-fit: contain;
}

.logo-default {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 32px;
}

.logo-text {
  font-size: 24px;
  font-weight: 700;
  color: white;
}

.sidebar-nav {
  flex: 1;
  padding: 20px 0;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  transition: all 0.2s;
  cursor: pointer;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.router-link-active {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border-left: 4px solid white;
}

.nav-icon {
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.nav-text {
  font-size: 15px;
  font-weight: 500;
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
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 16px;
  flex-shrink: 0;
}

.user-details {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: white;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.user-empresa {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  font-weight: 600;
  margin-top: 2px;
}

.logout-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: rgba(231, 76, 60, 0.2);
  border: 1px solid rgba(231, 76, 60, 0.3);
  border-radius: 8px;
  color: #ff6b6b;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.logout-btn:hover {
  background: rgba(231, 76, 60, 0.3);
  border-color: rgba(231, 76, 60, 0.5);
}

.main-content {
  flex: 1;
  margin-left: 260px;
  padding: 32px;
  min-height: 100vh;
}

@media (max-width: 768px) {
  .sidebar {
    width: 70px;
  }

  .sidebar-header {
    padding: 15px 10px;
  }

  .logo-empresa {
    max-width: 50px;
    max-height: 50px;
  }

  .logo-text {
    display: none;
  }

  .nav-text {
    display: none;
  }

  .user-details {
    display: none;
  }

  .logout-btn span:last-child {
    display: none;
  }

  .main-content {
    margin-left: 70px;
  }
}
</style>