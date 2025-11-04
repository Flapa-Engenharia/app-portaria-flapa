<template>
  <AppLayout>
    <div class="minhas-entregas-view">
      <div class="header">
        <h1>Minhas Entregas</h1>
        <button @click="showModal = true" class="btn-primary">
          + Nova Entrega Esperada
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card pendentes">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>{{ entregasPendentes.length }}</h3>
            <p>Aguardando Recebimento</p>
          </div>
        </div>
        <div class="stat-card recebidas">
          <div class="stat-icon">✅</div>
          <div class="stat-content">
            <h3>{{ entregasRecebidas.length }}</h3>
            <p>Já Recebidas</p>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          :class="['tab', { active: abaAtiva === 'pendentes' }]"
          @click="abaAtiva = 'pendentes'"
        >
          📦 Pendentes ({{ entregasPendentes.length }})
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'recebidas' }]"
          @click="abaAtiva = 'recebidas'"
        >
          ✅ Recebidas ({{ entregasRecebidas.length }})
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'todas' }]"
          @click="abaAtiva = 'todas'"
        >
          📋 Todas ({{ entregas.length }})
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando entregas...</div>

      <!-- Lista de Entregas -->
      <div v-else class="entregas-grid">
        <div
          v-for="entrega in entregasFiltradas"
          :key="entrega.id"
          class="entrega-card"
        >
          <div class="entrega-header">
            <span :class="['status-badge', entrega.entregue ? 'recebida' : 'pendente']">
              {{ entrega.entregue ? '✅ Recebida' : '📦 Aguardando' }}
            </span>
            <span v-if="entrega.data_entrega" class="data-badge">
              {{ formatDate(entrega.data_entrega) }}
            </span>
          </div>

          <div class="entrega-body">
            <h3>{{ entrega.descricao }}</h3>
            
            <div class="info-row">
              <span class="label">Recebido em:</span>
              <span>{{ formatDateTime(entrega.data_recebimento) }}</span>
            </div>

            <div v-if="entrega.recebido_por" class="info-row">
              <span class="label">Recebido por:</span>
              <span>{{ entrega.recebido_por }}</span>
            </div>

            <div v-if="entrega.entregue && entrega.data_entrega" class="info-row success">
              <span class="label">✅ Entregue em:</span>
              <span>{{ formatDateTime(entrega.data_entrega) }}</span>
            </div>
          </div>

          <div v-if="!entrega.entregue" class="entrega-footer">
            <p class="aguardando-text">
              🕐 Aguardando retirada na portaria
            </p>
          </div>
        </div>

        <div v-if="entregasFiltradas.length === 0" class="empty">
          <div class="empty-icon">📭</div>
          <p>{{ getEmptyMessage() }}</p>
        </div>
      </div>

      <!-- Modal Nova Entrega -->
      <div v-if="showModal" class="modal-overlay" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h2>Registrar Entrega Esperada</h2>
            <button @click="closeModal" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarEntrega" class="modal-form">
            <div class="info-box">
              <p>
                ℹ️ Registre aqui se você está aguardando alguma entrega.
                A portaria será notificada e quando sua encomenda chegar,
                você receberá uma notificação.
              </p>
            </div>

            <div class="form-group">
              <label>Descrição da Entrega *</label>
              <textarea
                v-model="formData.descricao"
                rows="3"
                required
                placeholder="Ex: Notebook Dell, Pedido Amazon, Documentos da contabilidade..."
                class="form-input"
              ></textarea>
              <small>Descreva o que você está esperando receber</small>
            </div>

            <div class="form-group">
              <label>Previsão de Chegada (Opcional)</label>
              <input
                v-model="formData.previsao"
                type="date"
                class="form-input"
              />
              <small>Se souber quando vai chegar, informe aqui</small>
            </div>

            <div class="form-group">
              <label>Transportadora/Origem (Opcional)</label>
              <input
                v-model="formData.origem"
                type="text"
                placeholder="Ex: Correios, Jadlog, Amazon..."
                class="form-input"
              />
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModal" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : 'Registrar Entrega' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'
import { useColaboradorLogado } from '@/composables/usecolaboradorlogado'
import { useToast } from 'vue-toastification'

const toast = useToast()
const { colaboradorId, carregarMinhasEntregas } = useColaboradorLogado()

const entregas = ref([])
const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const abaAtiva = ref('pendentes')

// ✅ VARIÁVEL PARA REALTIME
let realtimeChannel = null

const formData = ref({
  descricao: '',
  previsao: '',
  origem: ''
})

const entregasPendentes = computed(() => {
  return entregas.value.filter(e => !e.entregue)
})

const entregasRecebidas = computed(() => {
  return entregas.value.filter(e => e.entregue)
})

const entregasFiltradas = computed(() => {
  if (abaAtiva.value === 'pendentes') return entregasPendentes.value
  if (abaAtiva.value === 'recebidas') return entregasRecebidas.value
  return entregas.value
})

const getLocalISOString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo'
  })
}

const getEmptyMessage = () => {
  if (abaAtiva.value === 'pendentes') return 'Nenhuma entrega pendente'
  if (abaAtiva.value === 'recebidas') return 'Nenhuma entrega recebida ainda'
  return 'Você ainda não tem entregas registradas'
}

const fetchEntregas = async () => {
  loading.value = true
  try {
    const data = await carregarMinhasEntregas()
    entregas.value = data
  } catch (error) {
    console.error('Erro ao carregar entregas:', error)
    toast.error('Erro ao carregar entregas')
  } finally {
    loading.value = false
  }
}

const salvarEntrega = async () => {
  if (!formData.value.descricao.trim()) {
    toast.warning('Preencha a descrição da entrega!')
    return
  }

  saving.value = true
  try {
    const dados = {
      destinatario_id: colaboradorId.value,
      descricao: formData.value.descricao,
      data_recebimento: getLocalISOString(),
      recebido_por: 'Aguardando',
      entregue: false
    }

    const { error } = await supabase
      .from('entregas')
      .insert([dados])

    if (error) throw error

    toast.success('✅ Entrega registrada! A portaria será notificada.')
    closeModal()
    fetchEntregas()
  } catch (error) {
    console.error('Erro ao registrar entrega:', error)
    toast.error('Erro ao registrar entrega')
  } finally {
    saving.value = false
  }
}

const closeModal = () => {
  showModal.value = false
  formData.value = {
    descricao: '',
    previsao: '',
    origem: ''
  }
}

// ✅ NOVO: CONFIGURAR SUPABASE REALTIME
const setupRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Minhas Entregas)...')
  
  realtimeChannel = supabase
    .channel('minhas-entregas-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'entregas',
        filter: `destinatario_id=eq.${colaboradorId.value}` // ✅ FILTRA APENAS SUAS ENTREGAS
      },
      (payload) => {
        console.log('🔔 Entrega atualizada:', payload.eventType)
        
        // Recarregar suas entregas
        fetchEntregas()
        
        // Notificações
        if (payload.eventType === 'INSERT') {
          toast.info('📦 Nova entrega registrada!')
        } else if (payload.eventType === 'UPDATE') {
          const data = payload.new
          if (data.entregue) {
            toast.success('✅ Sua entrega foi recebida!')
          }
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log('✅ Realtime conectado (Minhas Entregas)')
      }
    })
}

onMounted(() => {
  fetchEntregas()
  setupRealtime() // ✅ ATIVAR REALTIME
})

// ✅ LIMPAR REALTIME AO SAIR
onUnmounted(() => {
  if (realtimeChannel) {
    console.log('🔌 Desconectando Realtime (Minhas Entregas)')
    supabase.removeChannel(realtimeChannel)
  }
})
</script>

<style scoped>
.minhas-entregas-view {
  max-width: 1400px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.btn-primary {
  padding: 12px 24px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: #5568d3;
  transform: translateY(-2px);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stat-card.pendentes {
  border-left: 4px solid #f39c12;
}

.stat-card.recebidas {
  border-left: 4px solid #2ecc71;
}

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

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  background: white;
  padding: 16px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.tab {
  padding: 12px 24px;
  background: #ecf0f1;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  color: #2c3e50;
  transition: all 0.2s;
}

.tab:hover {
  background: #d5dbdb;
}

.tab.active {
  background: #667eea;
  color: white;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.entregas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.entrega-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.entrega-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.entrega-header {
  background: #f8f9fa;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.pendente {
  background: #fff3cd;
  color: #856404;
}

.status-badge.recebida {
  background: #d4edda;
  color: #155724;
}

.data-badge {
  font-size: 12px;
  color: #7f8c8d;
}

.entrega-body {
  padding: 20px;
}

.entrega-body h3 {
  margin: 0 0 16px 0;
  color: #2c3e50;
  font-size: 18px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row.success {
  background: #d4edda;
  padding: 12px;
  border-radius: 8px;
  margin-top: 8px;
}

.label {
  font-weight: 500;
  color: #7f8c8d;
  font-size: 14px;
}

.entrega-footer {
  padding: 16px 20px;
  background: #fff3cd;
  border-top: 1px solid #ffc107;
}

.aguardando-text {
  margin: 0;
  color: #856404;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
}

.empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty p {
  color: #7f8c8d;
  font-size: 16px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid #ecf0f1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
}

.btn-close {
  background: none;
  border: none;
  font-size: 32px;
  color: #95a5a6;
  cursor: pointer;
  line-height: 1;
}

.btn-close:hover {
  color: #2c3e50;
}

.modal-form {
  padding: 24px;
}

.info-box {
  background: #e3f2fd;
  border-left: 4px solid #2196f3;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 24px;
}

.info-box p {
  margin: 0;
  color: #1976d2;
  font-size: 14px;
  line-height: 1.6;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-group small {
  display: block;
  margin-top: 6px;
  color: #7f8c8d;
  font-size: 12px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  font-family: inherit;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

.modal-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.btn-cancel,
.btn-save {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  background: #ecf0f1;
  color: #2c3e50;
}

.btn-save {
  background: #667eea;
  color: white;
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .entregas-grid {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .tabs {
    flex-direction: column;
  }
}
</style>