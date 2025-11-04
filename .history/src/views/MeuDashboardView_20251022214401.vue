<template>
  <AppLayout>
    <div class="meu-dashboard-view">
      <!-- Header com Foto -->
      <div class="header">
        <div class="header-content">
          <!-- 📸 Foto do Colaborador -->
          <div class="colaborador-avatar">
            <template v-if="colaborador?.foto_url">
              <img
                :src="colaborador.foto_url"
                alt="Foto"
                class="avatar-img"
              />
            </template>
            <template v-else>
              <div class="avatar-placeholder">
                {{ getInitials() }}
              </div>
            </template>
          </div>

          <!-- Saudação -->
          <div class="header-text">
            <h1>Bem-vindo, {{ getPrimeiroNome() }}!</h1>
            <p class="subtitle">{{ getTodayFormatted() }}</p>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card entregas">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>{{ entregasPendentes }}</h3>
            <p>Entregas Pendentes</p>
          </div>
        </div>
        <div class="stat-card visitantes">
          <div class="stat-icon">📅</div>
          <div class="stat-content">
            <h3>{{ visitantesAgendados }}</h3>
            <p>Visitantes Agendados</p>
          </div>
        </div>
        <div class="stat-card veiculos">
          <div class="stat-icon">🚗</div>
          <div class="stat-content">
            <h3>{{ totalVeiculos }}</h3>
            <p>Veículos Cadastrados</p>
          </div>
        </div>
      </div>

      <!-- Ações Rápidas -->
      <div class="quick-actions">
        <h2>Ações Rápidas</h2>
        <div class="actions-grid">
          <router-link to="/minhas-entregas" class="action-card entregas">
            <div class="action-icon">📦</div>
            <div class="action-content">
              <h3>Minhas Entregas</h3>
              <p>Registrar entrega esperada</p>
            </div>
          </router-link>

          <router-link to="/meus-visitantes" class="action-card visitantes">
            <div class="action-icon">👥</div>
            <div class="action-content">
              <h3>Meus Visitantes</h3>
              <p>Agendar visitante</p>
            </div>
          </router-link>

          <router-link to="/meus-veiculos" class="action-card veiculos">
            <div class="action-icon">🚗</div>
            <div class="action-content">
              <h3>Meus Veículos</h3>
              <p>Gerenciar veículos</p>
            </div>
          </router-link>

          <router-link to="/meu-perfil" class="action-card perfil">
            <div class="action-icon">👤</div>
            <div class="action-content">
              <h3>Meu Perfil</h3>
              <p>Ver dados pessoais</p>
            </div>
          </router-link>
        </div>
      </div>

      <!-- Registros Recentes -->
      <div class="recent-section">
        <div class="section-header">
          <h2>Meus Últimos Registros</h2>
          <span class="badge">Últimos 5</span>
        </div>

        <div v-if="loadingRegistros" class="loading">
          Carregando registros...
        </div>

        <div v-else-if="registros.length > 0" class="registros-list">
          <div
            v-for="registro in registros"
            :key="registro.id"
            class="registro-item"
          >
            <div class="registro-icon">
              {{ registro.veiculo ? getVeiculoIcon(registro.veiculo.tipo) : '🚶' }}
            </div>
            <div class="registro-info">
              <div class="registro-main">
                <strong>{{ formatDate(registro.entrada) }}</strong>
                <span class="registro-time">{{ formatTime(registro.entrada) }}</span>
              </div>
              <div class="registro-details">
                <span v-if="registro.veiculo" class="detail-item">
                  🚗 {{ registro.veiculo.placa }}
                </span>
                <span class="detail-item">
                  🚪 {{ registro.portaria || '-' }}
                </span>
              </div>
            </div>
            <div class="registro-status">
              <span :class="['status-badge', registro.saida ? 'saiu' : 'presente']">
                {{ registro.saida ? '🔴 Saiu' : '🟢 Presente' }}
              </span>
            </div>
          </div>
        </div>

        <div v-else class="empty-registros">
          <p>Nenhum registro recente</p>
        </div>
      </div>

      <!-- Alertas -->
      <div v-if="entregasPendentes > 0" class="alert-section">
        <div class="alert alert-info">
          <span class="alert-icon">📦</span>
          <div class="alert-content">
            <strong>Você tem {{ entregasPendentes }} entrega(s) aguardando retirada!</strong>
            <p>Procure a portaria para retirar suas encomendas.</p>
          </div>
          <router-link to="/minhas-entregas" class="alert-action">
            Ver Entregas →
          </router-link>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'

const colaborador = ref(null)
const entregas = ref([])
const visitantes = ref([])
const veiculos = ref([])
const registros = ref([])
const loadingRegistros = ref(false)

const entregasPendentes = computed(() => {
  return entregas.value.filter(e => !e.entregue).length
})

const visitantesAgendados = computed(() => {
  return visitantes.value.filter(v => !v.entrada && v.agendamento).length
})

const totalVeiculos = computed(() => {
  return veiculos.value.length
})

// ✅ Buscar colaborador logado
const carregarColaborador = async () => {
  try {
    // Pegar usuário logado
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError) throw userError
    if (!user) {
      console.error('Usuário não autenticado')
      return
    }

    console.log('👤 Usuário logado:', user.id)

    // Buscar colaborador pelo user_id
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Erro ao buscar colaborador:', error)
      // Fallback: usar dados do usuário
      colaborador.value = {
        id: user.id,
        nome: user.email?.split('@')[0] || 'Usuário',
        email: user.email,
        foto_url: null
      }
    } else {
      console.log('✅ Colaborador encontrado:', data)
      colaborador.value = data
    }
  } catch (error) {
    console.error('Erro ao carregar colaborador:', error)
  }
}

// ✅ Buscar minhas entregas
const carregarEntregas = async () => {
  try {
    if (!colaborador.value?.id) return

    const { data, error } = await supabase
      .from('entregas')
      .select('*')
      .eq('colaborador_id', colaborador.value.id)
      .order('criado_em', { ascending: false })
      .limit(10)

    if (error) throw error
    
    console.log('📦 Entregas:', data)
    entregas.value = data || []
  } catch (error) {
    console.error('Erro ao carregar entregas:', error)
    entregas.value = []
  }
}

// ✅ Buscar meus visitantes
const carregarVisitantes = async () => {
  try {
    if (!colaborador.value?.id) return

    const { data, error } = await supabase
      .from('visitantes')
      .select('*')
      .eq('colaborador_responsavel_id', colaborador.value.id)
      .order('criado_em', { ascending: false })
      .limit(10)

    if (error) throw error
    
    console.log('👥 Visitantes:', data)
    visitantes.value = data || []
  } catch (error) {
    console.error('Erro ao carregar visitantes:', error)
    visitantes.value = []
  }
}

// ✅ Buscar meus veículos
const carregarVeiculos = async () => {
  try {
    if (!colaborador.value?.id) return

    const { data, error } = await supabase
      .from('veiculos')
      .select('*')
      .eq('colaborador_id', colaborador.value.id)
      .order('criado_em', { ascending: false })

    if (error) throw error
    
    console.log('🚗 Veículos:', data)
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
    veiculos.value = []
  }
}

// ✅ Buscar meus registros
const carregarRegistros = async () => {
  loadingRegistros.value = true
  try {
    if (!colaborador.value?.id) return

    const { data, error } = await supabase
      .from('registros_acesso')
      .select(`
        *,
        veiculo:veiculos(placa, tipo, modelo)
      `)
      .eq('colaborador_id', colaborador.value.id)
      .order('entrada', { ascending: false })
      .limit(5)

    if (error) throw error
    
    console.log('📋 Registros:', data)
    registros.value = data || []
  } catch (error) {
    console.error('Erro ao carregar registros:', error)
    registros.value = []
  } finally {
    loadingRegistros.value = false
  }
}

const getPrimeiroNome = () => {
  if (!colaborador.value?.nome) return 'Usuário'
  const nomes = colaborador.value.nome.split(' ')
  return nomes[0] || 'Usuário'
}

const getInitials = () => {
  if (!colaborador.value?.nome) return '?'
  const names = colaborador.value.nome.split(' ')
  if (names.length === 1) return names[0].charAt(0).toUpperCase()
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
}

const getTodayFormatted = () => {
  const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
  const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
  
  const now = new Date()
  const dayName = days[now.getDay()]
  const day = now.getDate()
  const month = months[now.getMonth()]
  
  return `${dayName}, ${day} de ${month}`
}

const getVeiculoIcon = (tipo) => {
  const icons = {
    carro: '🚗',
    moto: '🏍️',
    caminhao: '🚛',
    van: '🚐'
  }
  return icons[tipo] || '🚗'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit'
  })
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// ✅ Carregar tudo em sequência
const carregarTudo = async () => {
  await carregarColaborador()
  
  if (colaborador.value?.id) {
    await Promise.all([
      carregarEntregas(),
      carregarVisitantes(),
      carregarVeiculos(),
      carregarRegistros()
    ])
  }
}

onMounted(() => {
  carregarTudo()
})
</script>

<style scoped>
/* ... mesmo CSS do arquivo anterior ... */
.meu-dashboard-view {
  max-width: 1400px;
  margin: 0 auto;
}

.header {
  margin-bottom: 32px;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 20px;
  background: white;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.colaborador-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 4px solid #667eea;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 700;
}

.header-text {
  flex: 1;
}

.header h1 {
  font-size: 32px;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.subtitle {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-card.entregas { border-left: 4px solid #f39c12; }
.stat-card.visitantes { border-left: 4px solid #3498db; }
.stat-card.veiculos { border-left: 4px solid #9b59b6; }

.stat-icon { font-size: 48px; }

.stat-content h3 {
  font-size: 36px;
  margin: 0 0 4px 0;
  color: #2c3e50;
}

.stat-content p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.quick-actions { margin-bottom: 40px; }

.quick-actions h2 {
  font-size: 24px;
  color: #2c3e50;
  margin: 0 0 20px 0;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.action-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 16px;
  text-decoration: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
}

.action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.action-card.entregas { border-left: 4px solid #f39c12; }
.action-card.visitantes { border-left: 4px solid #3498db; }
.action-card.veiculos { border-left: 4px solid #9b59b6; }
.action-card.perfil { border-left: 4px solid #2ecc71; }

.action-icon { font-size: 40px; }

.action-content h3 {
  font-size: 16px;
  color: #2c3e50;
  margin: 0 0 4px 0;
}

.action-content p {
  font-size: 13px;
  color: #7f8c8d;
  margin: 0;
}

.recent-section {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 20px;
  color: #2c3e50;
  margin: 0;
}

.badge {
  padding: 6px 12px;
  background: #ecf0f1;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: #7f8c8d;
}

.loading, .empty-registros {
  text-align: center;
  padding: 40px;
  color: #7f8c8d;
}

.registros-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.registro-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  transition: background 0.2s;
}

.registro-item:hover { background: #ecf0f1; }

.registro-icon { font-size: 32px; }

.registro-info { flex: 1; }

.registro-main {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.registro-main strong {
  color: #2c3e50;
  font-size: 14px;
}

.registro-time {
  color: #7f8c8d;
  font-size: 13px;
}

.registro-details {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-item {
  font-size: 12px;
  color: #7f8c8d;
}

.registro-status { flex-shrink: 0; }

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.status-badge.presente {
  background: #d4edda;
  color: #155724;
}

.status-badge.saiu {
  background: #f8d7da;
  color: #721c24;
}

.alert-section { margin-bottom: 24px; }

.alert {
  background: white;
  padding: 20px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.alert.alert-info { border-left: 4px solid #3498db; }

.alert-icon { font-size: 32px; }

.alert-content { flex: 1; }

.alert-content strong {
  display: block;
  color: #2c3e50;
  margin-bottom: 4px;
  font-size: 15px;
}

.alert-content p {
  margin: 0;
  color: #7f8c8d;
  font-size: 13px;
}

.alert-action {
  padding: 10px 20px;
  background: #3498db;
  color: white;
  text-decoration: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transition: background 0.2s;
}

.alert-action:hover { background: #2980b9; }

@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    text-align: center;
  }

  .colaborador-avatar {
    width: 100px;
    height: 100px;
  }

  .header h1 { font-size: 24px; }
  .stats { grid-template-columns: 1fr; }
  .actions-grid { grid-template-columns: 1fr; }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .alert {
    flex-direction: column;
    text-align: center;
  }
}
</style>