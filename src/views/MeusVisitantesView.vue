<template>
  <AppLayout>
    <div class="meus-visitantes-view">
      <div class="header">
        <h1>Meus Visitantes</h1>
        <button @click="showModal = true" class="btn-primary">
          + Agendar Visitante
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card agendados">
          <div class="stat-icon">📅</div>
          <div class="stat-content">
            <h3>{{ visitantesAgendados.length }}</h3>
            <p>Agendados</p>
          </div>
        </div>
        <div class="stat-card presentes">
          <div class="stat-icon">✅</div>
          <div class="stat-content">
            <h3>{{ visitantesPresentes.length }}</h3>
            <p>Presentes Agora</p>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          :class="['tab', { active: abaAtiva === 'agendados' }]"
          @click="abaAtiva = 'agendados'"
        >
          📅 Agendados ({{ visitantesAgendados.length }})
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'hoje' }]"
          @click="abaAtiva = 'hoje'"
        >
          🕐 Hoje
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'historico' }]"
          @click="abaAtiva = 'historico'"
        >
          📋 Histórico
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando visitantes...</div>

      <!-- Lista de Visitantes -->
      <div v-else class="visitantes-grid">
        <div
          v-for="visitante in visitantesFiltrados"
          :key="visitante.id"
          class="visitante-card"
        >
          <div class="visitante-header">
            <span :class="['tipo-badge', visitante.tipo?.toLowerCase()]">
              {{ visitante.tipo }}
            </span>
            <span :class="['status-badge', getStatus(visitante).class]">
              {{ getStatus(visitante).text }}
            </span>
          </div>

          <div class="visitante-body">
            <h3>{{ visitante.nome }}</h3>
            
            <div v-if="visitante.empresa" class="info-row">
              <span class="label">Empresa:</span>
              <span>{{ visitante.empresa }}</span>
            </div>

            <div v-if="visitante.cpf" class="info-row">
              <span class="label">CPF:</span>
              <span>{{ formatCPF(visitante.cpf) }}</span>
            </div>

            <div v-if="visitante.agendamento" class="info-row highlight">
              <span class="label">📅 Agendado para:</span>
              <span>{{ formatDateTime(visitante.agendamento) }}</span>
            </div>

            <div v-if="visitante.tipo_veiculo" class="info-row">
              <span class="label">🚗 Veículo:</span>
              <span>{{ visitante.tipo_veiculo }} {{ visitante.modelo_veiculo ? `- ${visitante.modelo_veiculo}` : '' }}</span>
            </div>

            <div v-if="visitante.placa_veiculo" class="info-row">
              <span class="label">🔢 Placa:</span>
              <span>{{ visitante.placa_veiculo }}</span>
            </div>

            <div v-if="visitante.setor" class="info-row">
              <span class="label">🏢 Setor:</span>
              <span>{{ visitante.setor }}</span>
            </div>

            <div v-if="visitante.ramal" class="info-row">
              <span class="label">📞 Ramal:</span>
              <span>{{ visitante.ramal }}</span>
            </div>

            <div v-if="visitante.necessidade_desembarque" class="info-row warning">
              <span class="label">⚠️ Desembarque:</span>
              <span>Necessário</span>
            </div>

            <div v-if="visitante.entrada" class="info-row success">
              <span class="label">✅ Entrada:</span>
              <span>{{ formatDateTime(visitante.entrada) }}</span>
            </div>

            <div v-if="visitante.saida" class="info-row">
              <span class="label">🚪 Saída:</span>
              <span>{{ formatDateTime(visitante.saida) }}</span>
            </div>

            <div v-if="visitante.observacao" class="observacao">
              <strong>Obs:</strong> {{ visitante.observacao }}
            </div>
          </div>

          <div class="visitante-actions">
            <button
              v-if="!visitante.entrada"
              @click="editarVisitante(visitante)"
              class="btn-edit"
            >
              ✏️ Editar
            </button>
            <button
              @click="verDetalhes(visitante)"
              class="btn-details"
            >
              👁️ Detalhes
            </button>
          </div>
        </div>

        <div v-if="visitantesFiltrados.length === 0" class="empty">
          <div class="empty-icon">👥</div>
          <p>{{ getEmptyMessage() }}</p>
        </div>
      </div>

      <!-- Modal Agendar/Editar -->
      <div v-if="showModal" class="modal-overlay" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h2>{{ isEditing ? 'Editar Visitante' : 'Agendar Visitante' }}</h2>
            <button @click="closeModal" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarVisitante" class="modal-form">
            <div class="form-group">
              <label>Tipo *</label>
              <select v-model="formData.tipo" required class="form-input">
                <option value="">Selecione</option>
                <option value="Visitante">Visitante</option>
                <option value="Fornecedor">Fornecedor</option>
                <option value="Terceiro">Terceiro</option>
              </select>
            </div>

            <div class="form-group">
              <label>Nome Completo *</label>
              <input
                v-model="formData.nome"
                type="text"
                required
                placeholder="Nome do visitante"
                class="form-input"
              />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>CPF</label>
                <input
                  v-model="formData.cpf"
                  type="text"
                  placeholder="000.000.000-00"
                  class="form-input"
                  @input="formatCPFInput"
                  maxlength="14"
                />
              </div>

              <div class="form-group">
                <label>Empresa</label>
                <input
                  v-model="formData.empresa"
                  type="text"
                  placeholder="Nome da empresa"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Setor</label>
                <input
                  v-model="formData.setor"
                  type="text"
                  placeholder="Ex: TI, RH, Produção"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Ramal</label>
                <input
                  v-model="formData.ramal"
                  type="text"
                  placeholder="Ex: 2025"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-group">
              <label>Data e Hora do Agendamento *</label>
              <input
                v-model="formData.agendamento"
                type="datetime-local"
                required
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="checkbox-label">
                <input
                  v-model="formData.necessidade_desembarque"
                  type="checkbox"
                  class="form-checkbox"
                />
                <span>Necessita desembarque de mercadorias/equipamentos</span>
              </label>
            </div>

            <!-- 🚗 DADOS DO VEÍCULO -->
            <div class="form-section">
              <h3 class="section-title">🚗 Dados do Veículo (Opcional)</h3>
              
              <div class="form-row">
                <div class="form-group">
                  <label>Tipo de Veículo</label>
                  <select v-model="formData.tipo_veiculo" class="form-input">
                    <option value="">Nenhum</option>
                    <option value="Carro">Carro</option>
                    <option value="Moto">Moto</option>
                    <option value="Caminhão">Caminhão</option>
                    <option value="Van">Van</option>
                  </select>
                </div>

                <div class="form-group">
                  <label>Placa</label>
                  <input
                    v-model="formData.placa_veiculo"
                    type="text"
                    placeholder="ABC-1234"
                    class="form-input"
                    @input="formatPlacaInput"
                    maxlength="8"
                  />
                </div>
              </div>

              <div class="form-group">
                <label>Modelo do Veículo</label>
                <input
                  v-model="formData.modelo_veiculo"
                  type="text"
                  placeholder="Ex: Gol, CG 160, Mercedes Sprinter"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-group">
              <label>Observações</label>
              <textarea
                v-model="formData.observacao"
                rows="3"
                placeholder="Motivo da visita, documentos necessários, etc..."
                class="form-input"
              ></textarea>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModal" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Detalhes -->
      <div v-if="showModalDetalhes" class="modal-overlay" @click="showModalDetalhes = false">
        <div class="modal-content modal-detalhes" @click.stop>
          <div class="modal-header">
            <h2>Detalhes do Visitante</h2>
            <button @click="showModalDetalhes = false" class="btn-close">×</button>
          </div>

          <div class="detalhes-content">
            <div class="detalhe-row">
              <span class="label">Nome:</span>
              <span class="value">{{ visitanteDetalhes?.nome }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Tipo:</span>
              <span class="value">{{ visitanteDetalhes?.tipo }}</span>
            </div>
            <div v-if="visitanteDetalhes?.cpf" class="detalhe-row">
              <span class="label">CPF:</span>
              <span class="value">{{ formatCPF(visitanteDetalhes.cpf) }}</span>
            </div>
            <div v-if="visitanteDetalhes?.empresa" class="detalhe-row">
              <span class="label">Empresa:</span>
              <span class="value">{{ visitanteDetalhes.empresa }}</span>
            </div>
            <div v-if="visitanteDetalhes?.setor" class="detalhe-row">
              <span class="label">Setor:</span>
              <span class="value">{{ visitanteDetalhes.setor }}</span>
            </div>
            <div v-if="visitanteDetalhes?.ramal" class="detalhe-row">
              <span class="label">Ramal:</span>
              <span class="value">{{ visitanteDetalhes.ramal }}</span>
            </div>
            <div v-if="visitanteDetalhes?.agendamento" class="detalhe-row">
              <span class="label">Agendamento:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.agendamento) }}</span>
            </div>
            <div v-if="visitanteDetalhes?.tipo_veiculo" class="detalhe-row">
              <span class="label">Tipo Veículo:</span>
              <span class="value">{{ visitanteDetalhes.tipo_veiculo }}</span>
            </div>
            <div v-if="visitanteDetalhes?.modelo_veiculo" class="detalhe-row">
              <span class="label">Modelo:</span>
              <span class="value">{{ visitanteDetalhes.modelo_veiculo }}</span>
            </div>
            <div v-if="visitanteDetalhes?.placa_veiculo" class="detalhe-row">
              <span class="label">Placa:</span>
              <span class="value">{{ visitanteDetalhes.placa_veiculo }}</span>
            </div>
            <div v-if="visitanteDetalhes?.necessidade_desembarque" class="detalhe-row">
              <span class="label">Desembarque:</span>
              <span class="value">✅ Necessário</span>
            </div>
            <div v-if="visitanteDetalhes?.entrada" class="detalhe-row">
              <span class="label">Entrada:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.entrada) }}</span>
            </div>
            <div v-if="visitanteDetalhes?.saida" class="detalhe-row">
              <span class="label">Saída:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.saida) }}</span>
            </div>
            <div v-if="visitanteDetalhes?.observacao" class="detalhe-row full-width">
              <span class="label">Observação:</span>
              <span class="value">{{ visitanteDetalhes.observacao }}</span>
            </div>
          </div>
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
const { colaboradorId, carregarMeusVisitantes } = useColaboradorLogado()

const visitantes = ref([])
const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const showModalDetalhes = ref(false)
const isEditing = ref(false)
const abaAtiva = ref('agendados')
const visitanteDetalhes = ref(null)

// ✅ VARIÁVEL PARA REALTIME
let realtimeChannel = null

const formData = ref({
  id: null,
  tipo: '',
  nome: '',
  cpf: '',
  empresa: '',
  setor: '',
  ramal: '',
  agendamento: '',
  necessidade_desembarque: false,
  tipo_veiculo: '',
  modelo_veiculo: '',
  placa_veiculo: '',
  observacao: ''
})

const visitantesAgendados = computed(() => {
  return visitantes.value.filter(v => !v.entrada && v.agendamento)
})

const visitantesPresentes = computed(() => {
  return visitantes.value.filter(v => v.entrada && !v.saida)
})

const visitantesFiltrados = computed(() => {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  if (abaAtiva.value === 'agendados') {
    return visitantesAgendados.value
  }
  
  if (abaAtiva.value === 'hoje') {
    return visitantes.value.filter(v => {
      if (!v.entrada) return false
      const entrada = new Date(v.entrada)
      entrada.setHours(0, 0, 0, 0)
      return entrada.getTime() === hoje.getTime()
    })
  }

  return visitantes.value
})

const getStatus = (visitante) => {
  if (visitante.saida) {
    return { text: '✅ Finalizado', class: 'finalizado' }
  }
  if (visitante.entrada) {
    return { text: '🟢 Presente', class: 'presente' }
  }
  return { text: '📅 Agendado', class: 'agendado' }
}

const formatCPF = (cpf) => {
  if (!cpf) return '-'
  const numbers = cpf.replace(/\D/g, '')
  return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

const formatCPFInput = (e) => {
  let valor = e.target.value.replace(/\D/g, '')
  if (valor.length > 11) valor = valor.slice(0, 11)
  
  if (valor.length > 9) {
    valor = valor.replace(/(\d{3})(\d{3})(\d{3})(\d{0,2})/, '$1.$2.$3-$4')
  } else if (valor.length > 6) {
    valor = valor.replace(/(\d{3})(\d{3})(\d{0,3})/, '$1.$2.$3')
  } else if (valor.length > 3) {
    valor = valor.replace(/(\d{3})(\d{0,3})/, '$1.$2')
  }
  
  formData.value.cpf = valor
}

const formatPlacaInput = (e) => {
  let valor = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  
  if (valor.length > 3) {
    valor = valor.slice(0, 3) + '-' + valor.slice(3, 7)
  }
  
  formData.value.placa_veiculo = valor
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
  if (abaAtiva.value === 'agendados') return 'Nenhum visitante agendado'
  if (abaAtiva.value === 'hoje') return 'Nenhuma visita hoje'
  return 'Nenhum visitante registrado'
}

const fetchVisitantes = async () => {
  loading.value = true
  try {
    const data = await carregarMeusVisitantes()
    visitantes.value = data
  } catch (error) {
    console.error('Erro ao carregar visitantes:', error)
    toast.error('Erro ao carregar visitantes')
  } finally {
    loading.value = false
  }
}

const salvarVisitante = async () => {
  if (!formData.value.nome || !formData.value.tipo) {
    toast.warning('Preencha os campos obrigatórios!')
    return
  }

  saving.value = true
  try {
    const dados = {
      tipo: formData.value.tipo,
      nome: formData.value.nome,
      cpf: formData.value.cpf || null,
      empresa: formData.value.empresa || null,
      setor: formData.value.setor || null,
      ramal: formData.value.ramal || null,
      responsavel_id: colaboradorId.value,
      agendamento: formData.value.agendamento,
      necessidade_desembarque: formData.value.necessidade_desembarque,
      tipo_veiculo: formData.value.tipo_veiculo || null,
      modelo_veiculo: formData.value.modelo_veiculo || null,
      placa_veiculo: formData.value.placa_veiculo || null,
      observacao: formData.value.observacao || null,
      criado_em: new Date().toISOString()
    }

    if (isEditing.value) {
      const { error } = await supabase
        .from('visitantes')
        .update(dados)
        .eq('id', formData.value.id)

      if (error) throw error
      toast.success('✅ Visitante atualizado!')
    } else {
      const { error } = await supabase
        .from('visitantes')
        .insert([dados])

      if (error) throw error
      toast.success('✅ Visitante agendado! A portaria foi notificada.')
    }

    closeModal()
    fetchVisitantes()
  } catch (error) {
    console.error('Erro ao salvar visitante:', error)
    toast.error('Erro ao salvar visitante')
  } finally {
    saving.value = false
  }
}

const editarVisitante = (visitante) => {
  formData.value = {
    id: visitante.id,
    tipo: visitante.tipo,
    nome: visitante.nome,
    cpf: visitante.cpf || '',
    empresa: visitante.empresa || '',
    setor: visitante.setor || '',
    ramal: visitante.ramal || '',
    agendamento: visitante.agendamento ? visitante.agendamento.slice(0, 16) : '',
    necessidade_desembarque: visitante.necessidade_desembarque || false,
    tipo_veiculo: visitante.tipo_veiculo || '',
    modelo_veiculo: visitante.modelo_veiculo || '',
    placa_veiculo: visitante.placa_veiculo || '',
    observacao: visitante.observacao || ''
  }
  isEditing.value = true
  showModal.value = true
}

const verDetalhes = (visitante) => {
  visitanteDetalhes.value = visitante
  showModalDetalhes.value = true
}

const closeModal = () => {
  showModal.value = false
  isEditing.value = false
  formData.value = {
    id: null,
    tipo: '',
    nome: '',
    cpf: '',
    empresa: '',
    setor: '',
    ramal: '',
    agendamento: '',
    necessidade_desembarque: false,
    tipo_veiculo: '',
    modelo_veiculo: '',
    placa_veiculo: '',
    observacao: ''
  }
}

// ✅ CONFIGURAR REALTIME (COM DEBUG)
const setupRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Meus Visitantes)...')
  console.log('📋 Colaborador ID:', colaboradorId.value)
  
  realtimeChannel = supabase
    .channel('meus-visitantes-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'visitantes',
        filter: `responsavel_id=eq.${colaboradorId.value}`
      },
      (payload) => {
        console.log('🔔 REALTIME FUNCIONOU! (Meus Visitantes)', payload)
        
        fetchVisitantes()
        
        if (payload.eventType === 'INSERT') {
          toast.info('📅 Novo visitante agendado!')
        } else if (payload.eventType === 'UPDATE') {
          const data = payload.new
          if (data.entrada && !data.saida) {
            toast.success('✅ Seu visitante chegou!')
          } else if (data.saida) {
            toast.info('👋 Seu visitante saiu!')
          }
        }
      }
    )
    .subscribe((status) => {
      console.log('📡 Status Realtime (Meus Visitantes):', status)
      
      if (status === 'SUBSCRIBED') {
        console.log('✅ Realtime conectado (Meus Visitantes)')
        toast.success('🔔 Atualizações em tempo real ativadas!')
      } else if (status === 'CHANNEL_ERROR') {
        console.error('❌ Erro ao conectar Realtime')
        toast.error('Erro na conexão em tempo real')
      }
    })
}

onMounted(() => {
  fetchVisitantes()
  setupRealtime()
})

onUnmounted(() => {
  if (realtimeChannel) {
    console.log('🔌 Desconectando Realtime (Meus Visitantes)')
    supabase.removeChannel(realtimeChannel)
  }
})
</script>

<style scoped>
.meus-visitantes-view {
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

.stat-card.agendados {
  border-left: 4px solid #3498db;
}

.stat-card.presentes {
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

.visitantes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.visitante-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.visitante-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.visitante-header {
  background: #f8f9fa;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tipo-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: capitalize;
}

.tipo-badge.visitante {
  background: #e3f2fd;
  color: #1976d2;
}

.tipo-badge.fornecedor {
  background: #fff3e0;
  color: #f57c00;
}

.tipo-badge.terceiro {
  background: #f3e5f5;
  color: #7b1fa2;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.agendado {
  background: #e3f2fd;
  color: #1976d2;
}

.status-badge.presente {
  background: #d4edda;
  color: #155724;
}

.status-badge.finalizado {
  background: #ecf0f1;
  color: #7f8c8d;
}

.visitante-body {
  padding: 20px;
}

.visitante-body h3 {
  margin: 0 0 16px 0;
  color: #2c3e50;
  font-size: 18px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row.highlight {
  background: #fff3cd;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-bottom: none;
}

.info-row.success {
  background: #d4edda;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-bottom: none;
}

.info-row.warning {
  background: #fff3cd;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-bottom: none;
}

.label {
  font-weight: 500;
  color: #7f8c8d;
  font-size: 14px;
}

.observacao {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  font-size: 14px;
  color: #2c3e50;
}

.visitante-actions {
  padding: 16px 20px;
  border-top: 1px solid #ecf0f1;
  display: flex;
  gap: 12px;
}

.btn-edit,
.btn-details {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit {
  background: #e3f2fd;
  color: #1976d2;
}

.btn-edit:hover {
  background: #bbdefb;
}

.btn-details {
  background: #f3e5f5;
  color: #7b1fa2;
}

.btn-details:hover {
  background: #e1bee7;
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
  max-width: 700px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid #ecf0f1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  background: white;
  z-index: 1;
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

.form-section {
  margin-top: 24px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 2px dashed #d5dbdb;
}

.section-title {
  margin: 0 0 20px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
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

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 2px solid #ecf0f1;
  transition: all 0.2s;
}

.checkbox-label:hover {
  background: #ecf0f1;
}

.form-checkbox {
  width: 20px;
  height: 20px;
  cursor: pointer;
  accent-color: #667eea;
}

.checkbox-label span {
  font-size: 14px;
  color: #2c3e50;
  font-weight: 500;
}

.modal-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #ecf0f1;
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
  transition: all 0.2s;
}

.btn-cancel {
  background: #ecf0f1;
  color: #2c3e50;
}

.btn-cancel:hover {
  background: #d5dbdb;
}

.btn-save {
  background: #667eea;
  color: white;
}

.btn-save:hover:not(:disabled) {
  background: #5568d3;
  transform: translateY(-1px);
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-detalhes {
  max-width: 600px;
}

.detalhes-content {
  padding: 24px;
}

.detalhe-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #ecf0f1;
}

.detalhe-row:last-child {
  border-bottom: none;
}

.detalhe-row.full-width {
  flex-direction: column;
  gap: 8px;
}

.detalhe-row .label {
  font-weight: 500;
  color: #7f8c8d;
  min-width: 150px;
}

.detalhe-row .value {
  font-weight: 600;
  color: #2c3e50;
  text-align: right;
}

.detalhe-row.full-width .value {
  text-align: left;
}

@media (max-width: 768px) {
  .visitantes-grid {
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

  .form-row {
    grid-template-columns: 1fr;
  }

  .modal-content {
    max-width: 100%;
  }

  .detalhe-row {
    flex-direction: column;
    gap: 4px;
  }

  .detalhe-row .label {
    min-width: auto;
  }

  .detalhe-row .value {
    text-align: left;
  }
}
</style>