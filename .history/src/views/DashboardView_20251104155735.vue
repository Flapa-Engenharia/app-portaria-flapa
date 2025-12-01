<template>
  <AppLayout>
    <div class="dashboard">
      <div class="welcome-banner">
        <h1>Bem-vindo(a), {{ authStore.userName }}!</h1>
        <p>{{ greeting }}</p>
      </div>

      <!-- Cards de Estatísticas -->
      <div class="stats-grid">
        <div class="stat-card pessoas">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ stats.pessoasPresentes }}</h3>
            <p>Pessoas Presentes</p>
          </div>
        </div>

         <!-- Cards de Estatísticas -->
      <div class="stats-grid">
        <div class="stat-card pessoas">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ stats.pessoasPresentes }}</h3>
            <p>Pessoas Presentes</p>
          </div>
        </div>

        <div class="stat-card registros">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ stats.registrosHoje }}</h3>
            <p>Registros Hoje</p>
          </div>
        </div>

        <div class="stat-card visitantes">
          <div class="stat-icon">🚶</div>
          <div class="stat-content">
            <h3>{{ stats.visitantesHoje }}</h3>
            <p>Visitantes Hoje</p>
          </div>
        </div>

        <div class="stat-card entregas">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>{{ stats.entregasPendentes }}</h3>
            <p>Entregas Pendentes</p>
          </div>
        </div>
      </div>

      <!-- Ações Rápidas -->
      <div class="quick-actions">
        <h2>Ações Rápidas</h2>
        <div class="actions-grid">
          <router-link to="/portaria" class="action-card">
            <span class="action-icon">🚪</span>
            <h3>Registrar Entrada</h3>
            <p>Registrar entrada de colaborador</p>
          </router-link>

          <router-link to="/visitantes" class="action-card">
            <span class="action-icon">👥</span>
            <h3>Novo Visitante</h3>
            <p>Cadastrar visitante</p>
          </router-link>

          <router-link to="/entregas" class="action-card">
            <span class="action-icon">📦</span>
            <h3>Nova Entrega</h3>
            <p>Registrar entrega</p>
          </router-link>

          <router-link v-if="authStore.isAdmin" to="/colaboradores" class="action-card">
            <span class="action-icon">👔</span>
            <h3>Gerenciar Colaboradores</h3>
            <p>Adicionar e editar colaboradores</p>
          </router-link>
        </div>
      </div>

      <!-- Últimas Atividades -->
      <div class="recent-activity">
        <h2>Atividades Recentes</h2>
        <div v-if="loading" class="loading">Carregando...</div>
        <div v-else-if="recentActivities.length === 0" class="empty">
          Nenhuma atividade hoje
        </div>
        <div v-else class="activity-list">
          <div
            v-for="activity in recentActivities"
            :key="activity.id"
            class="activity-item"
          >
            <div class="activity-icon">{{ activity.icon }}</div>
            <div class="activity-content">
              <h4>{{ activity.title }}</h4>
              <p>{{ activity.description }}</p>
              <span class="activity-time">{{ activity.time }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue' // ✅ ADICIONAR onUnmounted
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/config/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import { useToast } from 'vue-toastification'

const toast = useToast()
const authStore = useAuthStore()
const loading = ref(true)

const stats = ref({
  pessoasPresentes: 0,
  registrosHoje: 0,
  visitantesHoje: 0,
  entregasPendentes: 0
})

const recentActivities = ref([])

// ✅ VARIÁVEIS PARA REALTIME (uma para cada tabela)
let portariaChannel = null
let visitantesChannel = null
let entregasChannel = null

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia!'
  if (hour < 18) return 'Boa tarde!'
  return 'Boa noite!'
})

// ✅ VERSÃO SIMPLIFICADA - Cole no seu DashboardView.vue

const loadStats = async () => {
  try {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const inicioHoje = hoje.toISOString()
    
    const amanha = new Date(hoje)
    amanha.setDate(amanha.getDate() + 1)
    const fimHoje = amanha.toISOString()

    // Pessoas presentes (sem saída)
    const { count: presentes } = await supabase
      .from('registros_portaria')
      .select('*', { count: 'exact', head: true })
      .is('saida', null)

    stats.value.pessoasPresentes = presentes || 0

    // Registros de hoje
    const { count: registros } = await supabase
      .from('registros_portaria')
      .select('*', { count: 'exact', head: true })
      .gte('entrada', inicioHoje)
      .lt('entrada', fimHoje)

    stats.value.registrosHoje = registros || 0

    // ✅ VISITANTES HOJE = Agendados OU que já chegaram
    // Buscar TODOS os visitantes de hoje
    const { data: visitantesHoje, error } = await supabase
      .from('visitantes')
      .select('*')
      .or(`agendamento.gte.${inicioHoje},entrada.gte.${inicioHoje}`)
      .or(`agendamento.lt.${fimHoje},entrada.lt.${fimHoje}`)

    if (error) {
      console.error('❌ Erro ao buscar visitantes:', error)
      
      // ✅ MÉTODO ALTERNATIVO (mais compatível)
      const promises = [
        supabase.from('visitantes').select('id').gte('agendamento', inicioHoje).lt('agendamento', fimHoje),
        supabase.from('visitantes').select('id').gte('entrada', inicioHoje).lt('entrada', fimHoje)
      ]
      
      const results = await Promise.all(promises)
      const agendados = results[0].data || []
      const chegaram = results[1].data || []
      
      // Remover duplicatas
      const idsUnicos = new Set([...agendados.map(v => v.id), ...chegaram.map(v => v.id)])
      stats.value.visitantesHoje = idsUnicos.size
    } else {
      // Remover duplicatas (visitantes podem estar em ambas as condições)
      const idsUnicos = new Set(visitantesHoje.map(v => v.id))
      stats.value.visitantesHoje = idsUnicos.size
    }

    // Entregas pendentes
    const { count: entregas } = await supabase
      .from('entregas')
      .select('*', { count: 'exact', head: true })
      .eq('entregue', false)

    stats.value.entregasPendentes = entregas || 0

    console.log('📊 Stats:', stats.value) // ✅ DEBUG
  } catch (error) {
    console.error('❌ Erro ao carregar estatísticas:', error)
  }
}

const loadRecentActivities = async () => {
  try {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    // Últimos registros
    const { data: registros } = await supabase
      .from('registros_portaria')
      .select('*, colaborador:colaboradores(nome)')
      .gte('entrada', hoje.toISOString())
      .order('entrada', { ascending: false })
      .limit(5)

    recentActivities.value = registros?.map(r => ({
      id: r.id,
      icon: r.saida ? '↑' : '↓',
      title: r.saida ? 'Saída registrada' : 'Entrada registrada',
      description: r.colaborador?.nome || 'Colaborador',
      time: formatTime(r.saida || r.entrada)
    })) || []
  } catch (error) {
    console.error('Erro ao carregar atividades:', error)
  } finally {
    loading.value = false
  }
}

const formatTime = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// ✅ NOVO: CONFIGURAR REALTIME PARA REGISTROS PORTARIA
const setupPortariaRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Registros Portaria)...')
  
  portariaChannel = supabase
    .channel('dashboard-portaria-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'registros_portaria'
      },
      (payload) => {
        console.log('🔔 Registro portaria atualizado:', payload.eventType)
        
        // Atualizar stats e atividades
        loadStats()
        loadRecentActivities()
        
        // Notificações
        if (payload.eventType === 'INSERT') {
          toast.info('➕ Nova entrada registrada!')
        } else if (payload.eventType === 'UPDATE' && payload.new.saida) {
          toast.info('⬆️ Saída registrada!')
        }
      }
    )
    .subscribe()
}

// ✅ NOVO: CONFIGURAR REALTIME PARA VISITANTES
const setupVisitantesRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Visitantes)...')
  
  visitantesChannel = supabase
    .channel('dashboard-visitantes-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'visitantes'
      },
      (payload) => {
        console.log('🔔 Visitante atualizado:', payload.eventType)
        
        // Atualizar stats
        loadStats()
        
        // Notificações
        if (payload.eventType === 'INSERT') {
          toast.info('👥 Novo visitante registrado!')
        } else if (payload.eventType === 'UPDATE') {
          const data = payload.new
          if (data.entrada && !payload.old.entrada) {
            toast.info('⬇️ Visitante chegou!')
          } else if (data.saida && !payload.old.saida) {
            toast.info('⬆️ Visitante saiu!')
          }
        }
      }
    )
    .subscribe()
}

// ✅ NOVO: CONFIGURAR REALTIME PARA ENTREGAS
const setupEntregasRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Entregas)...')
  
  entregasChannel = supabase
    .channel('dashboard-entregas-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'entregas'
      },
      (payload) => {
        console.log('🔔 Entrega atualizada:', payload.eventType)
        
        // Atualizar stats
        loadStats()
        
        // Notificações
        if (payload.eventType === 'INSERT') {
          toast.info('📦 Nova entrega registrada!')
        } else if (payload.eventType === 'UPDATE' && payload.new.entregue) {
          toast.success('✅ Entrega finalizada!')
        }
      }
    )
    .subscribe()
}

// ✅ NOVO: FUNÇÃO PARA LIMPAR TODOS OS CANAIS
const cleanup = () => {
  if (portariaChannel) {
    console.log('🔌 Desconectando Realtime (Portaria)')
    supabase.removeChannel(portariaChannel)
  }
  if (visitantesChannel) {
    console.log('🔌 Desconectando Realtime (Visitantes)')
    supabase.removeChannel(visitantesChannel)
  }
  if (entregasChannel) {
    console.log('🔌 Desconectando Realtime (Entregas)')
    supabase.removeChannel(entregasChannel)
  }
}

onMounted(async () => {
  await Promise.all([loadStats(), loadRecentActivities()])
  
  // ✅ ATIVAR REALTIME EM TODAS AS TABELAS
  setupPortariaRealtime()
  setupVisitantesRealtime()
  setupEntregasRealtime()
})

// ✅ LIMPAR TODOS OS CANAIS AO SAIR
onUnmounted(() => {
  cleanup()
})
</script>

<style scoped>
.dashboard {
  max-width: 1400px;
  margin: 0 auto;
}

.welcome-banner {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 40px;
  border-radius: 16px;
  margin-bottom: 32px;
}

.welcome-banner h1 {
  font-size: 32px;
  margin: 0 0 8px 0;
}

.welcome-banner p {
  font-size: 18px;
  opacity: 0.9;
  margin: 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

.stat-card {
  background: white;
  padding: 28px;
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

.stat-card.pessoas { border-left: 4px solid #3498db; }
.stat-card.registros { border-left: 4px solid #2ecc71; }
.stat-card.visitantes { border-left: 4px solid #f39c12; }
.stat-card.entregas { border-left: 4px solid #e74c3c; }

.stat-icon {
  font-size: 48px;
}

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

.quick-actions,
.recent-activity {
  margin-bottom: 40px;
}

.quick-actions h2,
.recent-activity h2 {
  font-size: 24px;
  margin: 0 0 24px 0;
  color: #2c3e50;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.action-card {
  background: white;
  padding: 28px;
  border-radius: 12px;
  text-decoration: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  border: 2px solid transparent;
}

.action-card:hover {
  transform: translateY(-4px);
  border-color: #667eea;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
}

.action-icon {
  font-size: 40px;
  display: block;
  margin-bottom: 16px;
}

.action-card h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.action-card p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.activity-list {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.activity-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border-bottom: 1px solid #ecf0f1;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #ecf0f1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.activity-content {
  flex: 1;
}

.activity-content h4 {
  font-size: 16px;
  color: #2c3e50;
  margin: 0 0 4px 0;
}

.activity-content p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0 0 4px 0;
}

.activity-time {
  font-size: 12px;
  color: #95a5a6;
}

.loading,
.empty {
  text-align: center;
  padding: 40px;
  color: #7f8c8d;
  background: white;
  border-radius: 12px;
}

@media (max-width: 768px) {
  .welcome-banner {
    padding: 24px;
  }

  .welcome-banner h1 {
    font-size: 24px;
  }

  .stats-grid,
  .actions-grid {
    grid-template-columns: 1fr;
  }
}
</style>