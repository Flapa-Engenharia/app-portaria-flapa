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

            <div class="detalhe-row" v-if="visitanteDetalhes?.tipo">
              <span class="label">Tipo:</span>
              <span class="value">{{ visitanteDetalhes.tipo }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.empresa">
              <span class="label">Empresa:</span>
              <span class="value">{{ visitanteDetalhes.empresa }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.cpf">
              <span class="label">CPF:</span>
              <span class="value">{{ formatCPF(visitanteDetalhes.cpf) }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.setor">
              <span class="label">Setor:</span>
              <span class="value">{{ visitanteDetalhes.setor }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.ramal">
              <span class="label">Ramal:</span>
              <span class="value">{{ visitanteDetalhes.ramal }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.agendamento">
              <span class="label">Agendamento:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.agendamento) }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.tipo_veiculo">
              <span class="label">Veículo:</span>
              <span class="value">
                {{ visitanteDetalhes.tipo_veiculo }}
                {{ visitanteDetalhes.modelo_veiculo ? `- ${visitanteDetalhes.modelo_veiculo}` : '' }}
              </span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.placa_veiculo">
              <span class="label">Placa:</span>
              <span class="value">{{ visitanteDetalhes.placa_veiculo }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.necessidade_desembarque">
              <span class="label">Desembarque:</span>
              <span class="value">Necessário</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.entrada">
              <span class="label">Entrada:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.entrada) }}</span>
            </div>

            <div class="detalhe-row" v-if="visitanteDetalhes?.saida">
              <span class="label">Saída:</span>
              <span class="value">{{ formatDateTime(visitanteDetalhes.saida) }}</span>
            </div>

            <div class="detalhe-row full-width" v-if="visitanteDetalhes?.observacao">
              <span class="label">Observações:</span>
              <span class="value">{{ visitanteDetalhes.observacao }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/Layouts/AppLayout.vue'

const route = useRoute()
const router = useRouter()

const visitantes = ref([])
const loading = ref(false)
const showModal = ref(false)
const showModalDetalhes = ref(false)
const abaAtiva = ref('agendados')
const visitanteDetalhes = ref(null)
const saving = ref(false)
const isEditing = ref(false)

const formData = ref({
  id: null,
  tipo: '',
  nome: '',
  cpf: '',
  empresa: '',
  setor: '',
  ramal: '',
  agendamento: '',
  tipo_veiculo: '',
  placa_veiculo: '',
  modelo_veiculo: '',
  necessidade_desembarque: false,
  observacao: '',
})

// ========== COMPUTED PROPERTIES ==========

// ✅ CORREÇÃO: Visitantes presentes = TEM entrada E NÃO TEM saída
const visitantesPresentes = computed(() => {
  return visitantes.value.filter((v) => {
    // Um visitante está presente quando tem entrada mas não tem saída
    return v.entrada && !v.saida;
  });
});

// ✅ Visitantes agendados = NÃO tem entrada ainda
const visitantesAgendados = computed(() => {
  return visitantes.value.filter((v) => {
    // Um visitante está agendado quando não tem entrada registrada ainda
    return !v.entrada;
  });
});

// Visitantes de hoje (com entrada hoje)
const visitantesHoje = computed(() => {
  const hoje = new Date().toDateString();
  return visitantes.value.filter((v) => {
    if (!v.entrada) return false;
    const dataEntrada = new Date(v.entrada);
    return dataEntrada.toDateString() === hoje;
  });
});

// Histórico (já saíram)
const visitantesHistorico = computed(() => {
  return visitantes.value.filter((v) => v.saida);
});

const visitantesFiltrados = computed(() => {
  switch (abaAtiva.value) {
    case 'agendados':
      return visitantesAgendados.value
    case 'hoje':
      return visitantesHoje.value
    case 'historico':
      return visitantesHistorico.value
    default:
      return []
  }
})

// ========== MÉTODOS ==========

async function carregarVisitantes() {
  loading.value = true
  try {
    const response = await fetch(`/api/portarias/${route.params.portaria_id}/visitantes`, {
      headers: {
        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
      },
    })
    
    if (!response.ok) throw new Error('Erro ao carregar visitantes')
    
    const data = await response.json()
    visitantes.value = data
  } catch (error) {
    console.error('Erro ao carregar visitantes:', error)
    alert('Erro ao carregar visitantes. Tente novamente.')
  } finally {
    loading.value = false
  }
}

function getStatus(visitante) {
  if (visitante.saida) {
    return { text: '✓ Finalizado', class: 'finalizado' }
  }
  if (visitante.entrada) {
    return { text: '✓ Presente', class: 'presente' }
  }
  
  const now = new Date()
  const agendamento = new Date(visitante.agendamento)
  
  if (agendamento > now) {
    return { text: '📅 Agendado', class: 'agendado' }
  }
  
  return { text: '⏰ Aguardando', class: 'aguardando' }
}

function getEmptyMessage() {
  switch (abaAtiva.value) {
    case 'agendados':
      return 'Nenhum visitante agendado no momento'
    case 'hoje':
      return 'Nenhum visitante presente hoje'
    case 'historico':
      return 'Nenhum registro no histórico'
    default:
      return 'Nenhum visitante encontrado'
  }
}

function formatCPF(cpf) {
  if (!cpf) return ''
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

function formatDateTime(dateTime) {
  if (!dateTime) return ''
  const date = new Date(dateTime)
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCPFInput(event) {
  let value = event.target.value.replace(/\D/g, '')
  if (value.length > 11) value = value.slice(0, 11)
  
  if (value.length > 9) {
    value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  } else if (value.length > 6) {
    value = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3')
  } else if (value.length > 3) {
    value = value.replace(/(\d{3})(\d{1,3})/, '$1.$2')
  }
  
  formData.value.cpf = value
}

function formatPlacaInput(event) {
  let value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  
  if (value.length > 7) value = value.slice(0, 7)
  
  if (value.length > 3) {
    value = value.slice(0, 3) + '-' + value.slice(3)
  }
  
  formData.value.placa_veiculo = value
}

function editarVisitante(visitante) {
  isEditing.value = true
  formData.value = { ...visitante }
  
  if (formData.value.agendamento) {
    const date = new Date(formData.value.agendamento)
    const offset = date.getTimezoneOffset()
    const localDate = new Date(date.getTime() - offset * 60 * 1000)
    formData.value.agendamento = localDate.toISOString().slice(0, 16)
  }
  
  showModal.value = true
}

function verDetalhes(visitante) {
  visitanteDetalhes.value = visitante
  showModalDetalhes.value = true
}

function closeModal() {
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
    tipo_veiculo: '',
    placa_veiculo: '',
    modelo_veiculo: '',
    necessidade_desembarque: false,
    observacao: '',
  }
}

async function salvarVisitante() {
  saving.value = true
  
  try {
    const url = isEditing.value
      ? `/api/portarias/${route.params.portaria_id}/visitantes/${formData.value.id}`
      : `/api/portarias/${route.params.portaria_id}/visitantes`
    
    const method = isEditing.value ? 'PUT' : 'POST'
    
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
      },
      body: JSON.stringify({
        ...formData.value,
        cpf: formData.value.cpf.replace(/\D/g, ''),
        placa_veiculo: formData.value.placa_veiculo?.replace(/[^A-Z0-9]/g, ''),
      }),
    })
    
    if (!response.ok) {
      throw new Error('Erro ao salvar visitante')
    }
    
    await carregarVisitantes()
    closeModal()
  } catch (error) {
    console.error('Erro:', error)
    alert('Erro ao salvar visitante. Tente novamente.')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  carregarVisitantes()
})
</script>

<style scoped>
.meus-visitantes-view {
  min-height: 100vh;
  padding: 32px;
  background: #f7fafc;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 28px;
  font-weight: 700;
  color: #2c3e50;
  margin: 0;
}

.btn-primary {
  padding: 12px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

/* Stats Cards */
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  font-size: 40px;
}

.stat-content h3 {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  color: #2c3e50;
}

.stat-content p {
  margin: 4px 0 0;
  font-size: 14px;
  color: #7f8c8d;
}

/* Tabs */
.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  border-bottom: 2px solid #ecf0f1;
  padding-bottom: 0;
}

.tab {
  padding: 12px 24px;
  background: none;
  border: none;
  border-bottom: 3px solid transparent;
  color: #7f8c8d;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  bottom: -2px;
}

.tab:hover {
  color: #667eea;
}

.tab.active {
  color: #667eea;
  border-bottom-color: #667eea;
}

/* Loading */
.loading {
  text-align: center;
  padding: 60px 20px;
  font-size: 18px;
  color: #7f8c8d;
}

/* Grid de Visitantes */
.visitantes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.visitante-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.3s;
  overflow: hidden;
}

.visitante-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.visitante-header {
  padding: 16px 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 2px solid #ecf0f1;
}

.tipo-badge {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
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
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
}

.status-badge.agendado {
  background: #e3f2fd;
  color: #1976d2;
}

.status-badge.presente {
  background: #e8f5e9;
  color: #2e7d32;
}

.status-badge.aguardando {
  background: #fff3e0;
  color: #f57c00;
}

.status-badge.finalizado {
  background: #f5f5f5;
  color: #616161;
}

.visitante-body {
  padding: 20px;
}

.visitante-body h3 {
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 700;
  color: #2c3e50;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f5f7fa;
  font-size: 14px;
}

.info-row:last-of-type {
  border-bottom: none;
}

.info-row .label {
  color: #7f8c8d;
  font-weight: 500;
}

.info-row.highlight {
  background: #fff3cd;
  padding: 10px;
  border-radius: 6px;
  border: none;
  margin: 8px 0;
}

.info-row.warning {
  background: #fff3e0;
  padding: 10px;
  border-radius: 6px;
  border: none;
  margin: 8px 0;
  color: #f57c00;
}

.info-row.success {
  background: #e8f5e9;
  padding: 10px;
  border-radius: 6px;
  border: none;
  margin: 8px 0;
  color: #2e7d32;
}

.observacao {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-left: 3px solid #667eea;
  border-radius: 4px;
  font-size: 13px;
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

/* Modal */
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

/* Modal Detalhes */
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