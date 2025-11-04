<!-- ============================================ -->
<!-- PARTE 1: TEMPLATE                          -->
<!-- ============================================ -->

<template>
  <AppLayout>
    <div class="portaria-view">
      <!-- Header com botão de Exportar -->
      <div class="header">
        <h1>Controle de Portaria</h1>
        <div class="header-buttons">
          <button @click="showModalRelatorio = true" class="btn-export">
            📊 Exportar
          </button>
          <button @click="abrirModalRegistro" class="btn-primary">
            ↓ Registrar Entrada
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card presentes">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ pessoasPresentes }}</h3>
            <p>Pessoas Presentes</p>
          </div>
        </div>
        <div class="stat-card registros">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ totalRegistrosHoje }}</h3>
            <p>Registros Hoje</p>
          </div>
        </div>
      </div>

      <!-- Filtros e Tabs -->
      <div class="controls">
        <div class="tabs">
          <button
            :class="['tab', { active: abaAtiva === 'presentes' }]"
            @click="abaAtiva = 'presentes'"
          >
            🟢 Presentes ({{ registrosAbertos.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'hoje' }]"
            @click="abaAtiva = 'hoje'"
          >
            📅 Hoje ({{ registros.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'todos' }]"
            @click="abaAtiva = 'todos'; carregarTodos()"
          >
            📋 Todos
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'almoco' }]"
            @click="abaAtiva = 'almoco'"
          >
            🍽️ Almoço
          </button>
        </div>

        <div class="filters">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar colaborador..."
            class="search-input"
          />
          <select v-model="filterPortaria" class="filter-select">
            <option value="">Todas as portarias</option>
            <option value="Administrativo">Administrativo</option>
            <option value="Manutenção">Manutenção</option>
          </select>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando registros...</div>

      <!-- Tabela de Registros -->
      <div v-else class="table-container">
        <table class="registros-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Colaborador</th>
              <th>Veículo</th>
              <th>Portaria</th>
              <th>Entrada</th>
              <th>Saída</th>
              <th>Tempo</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in registrosFiltrados" :key="registro.id">
              <td>
                <span :class="['status-badge', registro.saida ? 'saiu' : 'presente']">
                  {{ registro.saida ? '🔴 Saiu' : '🟢 Presente' }}
                </span>
              </td>
              <td>
                <div class="colaborador-cell">
                  <div class="avatar-large">
                    <template v-if="registro.colaborador?.foto_url">
                      <img
                        :src="registro.colaborador.foto_url"
                        alt="Foto do colaborador"
                        class="avatar-img"
                      />
                    </template>
                    <template v-else>
                      {{ getInitials(registro.colaborador?.nome) }}
                    </template>
                  </div>
                  
                  <div class="colaborador-info">
                    <strong>{{ registro.colaborador?.nome || 'N/A' }}</strong>
                    <small>{{ registro.colaborador?.departamento || '-' }}</small>
                  </div>
                </div>
              </td>
              <td>
                <div v-if="registro.veiculo" class="veiculo-cell">
                  {{ getVeiculoIcon(registro.veiculo?.tipo) }}
                  <span>{{ registro.veiculo?.placa || '-' }}</span>
                </div>
                <span v-else class="text-muted">-</span>
              </td>
              <td>
                <span :class="['badge-portaria', registro.portaria?.toLowerCase()]">
                  {{ registro.portaria || '-' }}
                </span>
              </td>
              <td>
                <div class="datetime-cell">
                  <strong>{{ formatDate(registro.entrada) }}</strong>
                  <small>{{ formatTime(registro.entrada) }}</small>
                </div>
              </td>
              <td>
                <template v-if="registro.saida">
                  <div class="datetime-cell">
                    <strong>{{ formatDate(registro.saida) }}</strong>
                    <small>{{ formatTime(registro.saida) }}</small>
                  </div>
                </template>

                <template v-else-if="registro.saida_almoco || registro.retorno_almoco">
                  <div class="datetime-cell">
                    <div v-if="registro.saida_almoco" class="almoco-saida">
                      ⬆️ Saída: {{ formatTime(registro.saida_almoco) }}
                    </div>
                    <div v-if="registro.retorno_almoco" class="almoco-retorno">
                      ⬇️ Retorno: {{ formatTime(registro.retorno_almoco) }}
                    </div>
                  </div>
                </template>

                <template v-else>
                  <span class="text-present">Presente</span>
                </template>
              </td>
              <td>
                <strong>{{ calcularTempo(registro.entrada, registro.saida) }}</strong>
              </td>
              <td>
                <div class="action-buttons">
                  <button
                    v-if="!registro.saida_almoco && !registro.saida"
                    @click="registrarSaidaAlmoco(registro.id)"
                    class="btn-action almoco"
                    title="Registrar saída para almoço"
                  >
                    🍽️ Almoço
                  </button>

                  <button
                    v-if="registro.saida_almoco && !registro.retorno_almoco && !registro.saida"
                    @click="registrarRetornoAlmoco(registro.id)"
                    class="btn-action retorno"
                    title="Registrar retorno do almoço"
                  >
                    ↩️ Retorno
                  </button>

                  <button
                    v-if="!registro.saida"
                    @click="registrarSaida(registro.id)"
                    class="btn-action saida"
                    title="Registrar saída final"
                  >
                    ↑ Saída Final
                  </button>

                  <button
                    @click="verDetalhes(registro)"
                    class="btn-action detalhes"
                    title="Ver detalhes"
                  >
                    👁️
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="registrosFiltrados.length === 0" class="empty-table">
          Nenhum registro encontrado
        </div>
      </div>

      <!-- Modal Registrar Entrada -->
      <div v-if="showModalRegistro" class="modal-overlay" @click="closeModalRegistro">
        <div class="modal-content modal-with-photo" @click.stop>
          <div class="modal-header">
            <h2>Registrar Entrada</h2>
            <button @click="closeModalRegistro" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarRegistro" class="modal-form">
            
            <div v-if="colaboradorSelecionado" class="colaborador-preview">
              <div class="foto-container">
                <template v-if="colaboradorSelecionado.foto_url">
                  <img
                    :src="colaboradorSelecionado.foto_url"
                    alt="Foto do colaborador"
                    class="foto-colaborador"
                  />
                </template>
                <template v-else>
                  <div class="foto-placeholder">
                    {{ getInitials(colaboradorSelecionado.nome) }}
                  </div>
                </template>
              </div>
              <div class="colaborador-details">
                <h3>{{ colaboradorSelecionado.nome }}</h3>
                <div class="info-row">
                  <span class="info-label">📋 Departamento:</span>
                  <span class="info-text">{{ colaboradorSelecionado.departamento || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">🏢 Empresa:</span>
                  <span class="info-text">{{ colaboradorSelecionado.empresa || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">📍 Filial:</span>
                  <span class="info-text">{{ colaboradorSelecionado.filial || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">🔢 Matrícula:</span>
                  <span class="info-text">{{ colaboradorSelecionado.matricula || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">✅ Situação:</span>
                  <span :class="['status-badge-small', colaboradorSelecionado.situacao?.toLowerCase()]">
                    {{ colaboradorSelecionado.situacao || 'Ativo' }}
                  </span>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Colaborador *</label>
              <div class="search-field">
                <input
                  v-model="searchColaborador"
                  type="text"
                  placeholder="Digite para buscar..."
                  class="form-input"
                  @input="buscarColaboradores"
                  @focus="showColaboradoresList = true"
                  :disabled="!!formRegistro.colaborador_id"
                />
                
                <div v-if="showColaboradoresList && colaboradoresFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="colab in colaboradoresFiltrados"
                    :key="colab.id"
                    @click="selecionarColaborador(colab)"
                    class="dropdown-item"
                  >
                    <div class="dropdown-avatar">
                      <template v-if="colab.foto_url">
                        <img
                          :src="colab.foto_url"
                          alt="Foto do colaborador"
                        />
                      </template>
                      <template v-else>
                        <span>{{ getInitials(colab.nome) }}</span>
                      </template>
                    </div>
                    <div class="dropdown-info">
                      <strong>{{ colab.nome }}</strong>
                      <small>{{ colab.departamento || 'Sem departamento' }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.colaborador_id" class="selected-item">
                  <strong>{{ colaboradorSelecionado?.nome }}</strong>
                  <button
                    type="button"
                    @click="removerColaborador"
                    class="btn-remove"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Veículo (opcional)</label>
              <div class="search-field">
                <input
                  v-model="searchVeiculo"
                  type="text"
                  placeholder="Digite para buscar veículo..."
                  class="form-input"
                  @input="buscarVeiculos"
                  @focus="showVeiculosList = true"
                  :disabled="!formRegistro.colaborador_id || !!formRegistro.veiculo_id"
                />

                <div v-if="showVeiculosList && veiculosFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="veiculo in veiculosFiltrados"
                    :key="veiculo.id"
                    @click="selecionarVeiculo(veiculo)"
                    class="dropdown-item"
                  >
                    <div class="dropdown-info">
                      <strong>{{ veiculo.tipo }} - {{ veiculo.placa }}</strong>
                      <small>{{ veiculo.modelo }} {{ veiculo.cor }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.veiculo_id" class="selected-item">
                  <strong>{{ veiculoSelecionado?.tipo }} - {{ veiculoSelecionado?.placa }}</strong>
                  <button
                    type="button"
                    @click="removerVeiculo"
                    class="btn-remove"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Portaria *</label>
              <select v-model="formRegistro.portaria" required class="form-input">
                <option value="">Selecione</option>
                <option value="Administrativo">Administrativo</option>
                <option value="Manutenção">Manutenção</option>
              </select>
            </div>

            <div class="form-group">
              <label>
                Data e Hora de Entrada *
                <span class="field-hint">Deixe em branco para usar horário atual</span>
              </label>
              <div class="datetime-input">
                <input
                  v-model="formRegistro.entrada"
                  type="datetime-local"
                  class="form-input"
                />
              </div>
              <button
                type="button"
                @click="setHoraAtual"
                class="btn-hora-atual"
              >
                🕐 Usar Hora Atual
              </button>
            </div>

            <div class="form-group">
              <label>Observações</label>
              <textarea
                v-model="formRegistro.observacao"
                rows="3"
                placeholder="Observações sobre o registro..."
                class="form-input"
              ></textarea>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModalRegistro" class="btn-cancel">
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
            <h2>Detalhes do Registro</h2>
            <button @click="showModalDetalhes = false" class="btn-close">×</button>
          </div>

          <div class="detalhes-content">
            <div class="detalhe-row">
              <span class="label">Colaborador:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.nome }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Departamento:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.departamento || '-' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Empresa:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.empresa || '-' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Portaria:</span>
              <span class="value">{{ registroDetalhes?.portaria }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Entrada:</span>
              <span class="value">{{ formatDateTime(registroDetalhes?.entrada) }}</span>
            </div>
            <div v-if="registroDetalhes?.saida" class="detalhe-row">
              <span class="label">Saída:</span>
              <span class="value">{{ formatDateTime(registroDetalhes?.saida) }}</span>
            </div>
            <div v-if="registroDetalhes?.veiculo" class="detalhe-row">
              <span class="label">Veículo:</span>
              <span class="value">
                {{ registroDetalhes.veiculo.tipo }} - {{ registroDetalhes.veiculo.placa }}
              </span>
            </div>
            <div v-if="registroDetalhes?.observacao" class="detalhe-row">
              <span class="label">Observação:</span>
              <span class="value">{{ registroDetalhes.observacao }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Relatório -->
      <RelatorioModal
        v-if="showModalRelatorio"
        @close="showModalRelatorio = false"
      />
    </div>
  </AppLayout>
</template>
<!-- ============================================ -->
<!-- PARTE 2: SCRIPT                             -->
<!-- ============================================ -->

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/Layouts/AppLayout.vue'
import { supabase } from '@/utils/supabase'
import { useToast } from 'vue-toastification'
// ⭐ IMPORT DO MODAL DE RELATÓRIO
import RelatorioModal from '@/components/RelatorioModal.vue'

const toast = useToast()
const router = useRouter()

// Estados
const loading = ref(false)
const saving = ref(false)
const registros = ref([])
const colaboradores = ref([])
const veiculos = ref([])
const abaAtiva = ref('presentes')
const searchQuery = ref('')
const filterPortaria = ref('')

// Modals
const showModalRegistro = ref(false)
const showModalDetalhes = ref(false)
// ⭐ ESTADO DO MODAL DE RELATÓRIO
const showModalRelatorio = ref(false)
const registroDetalhes = ref(null)

// Busca
const searchColaborador = ref('')
const showColaboradoresList = ref(false)
const colaboradorSelecionado = ref(null)
const searchVeiculo = ref('')
const showVeiculosList = ref(false)
const veiculoSelecionado = ref(null)

// Form
const formRegistro = ref({
  colaborador_id: null,
  veiculo_id: null,
  portaria: '',
  entrada: '',
  observacao: ''
})

// Computeds
const registrosAbertos = computed(() => {
  return registros.value.filter(r => !r.saida)
})

const registrosNoAlmoco = computed(() => {
  return registros.value.filter(r => 
    r.saida_almoco && !r.retorno_almoco && !r.saida
  )
})

const pessoasPresentes = computed(() => registrosAbertos.value.length)

const totalRegistrosHoje = computed(() => {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return registros.value.filter(r => {
    const entrada = new Date(r.entrada)
    return entrada >= hoje
  }).length
})

const registrosFiltrados = computed(() => {
  let filtered = registros.value

  if (abaAtiva.value === 'presentes') {
    filtered = registrosAbertos.value
  } else if (abaAtiva.value === 'hoje') {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    filtered = filtered.filter(r => new Date(r.entrada) >= hoje)
  } else if (abaAtiva.value === 'almoco') {
    filtered = registrosNoAlmoco.value
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(r =>
      r.colaborador?.nome?.toLowerCase().includes(query)
    )
  }

  if (filterPortaria.value) {
    filtered = filtered.filter(r => r.portaria === filterPortaria.value)
  }

  return filtered
})

const colaboradoresFiltrados = computed(() => {
  if (!searchColaborador.value) return colaboradores.value.slice(0, 10)
  
  const query = searchColaborador.value.toLowerCase()
  return colaboradores.value
    .filter(c =>
      c.nome?.toLowerCase().includes(query) ||
      c.matricula?.toLowerCase().includes(query)
    )
    .slice(0, 10)
})

const veiculosFiltrados = computed(() => {
  if (!formRegistro.value.colaborador_id) return []
  
  const veiculosDoColab = veiculos.value.filter(v => 
    v.colaborador_id === formRegistro.value.colaborador_id
  )

  if (!searchVeiculo.value) return veiculosDoColab
  
  const query = searchVeiculo.value.toLowerCase()
  return veiculosDoColab.filter(v =>
    v.placa?.toLowerCase().includes(query) ||
    v.tipo?.toLowerCase().includes(query)
  )
})

// Funções Utilitárias
const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const getVeiculoIcon = (tipo) => {
  const icons = {
    carro: '🚗',
    moto: '🏍️',
    caminhao: '🚛',
    van: '🚐'
  }
  return icons[tipo?.toLowerCase()] || '🚗'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR')
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  return `${formatDate(dateStr)} ${formatTime(dateStr)}`
}

const calcularTempo = (entrada, saida) => {
  if (!entrada) return '-'
  
  const inicio = new Date(entrada)
  const fim = saida ? new Date(saida) : new Date()
  
  const diffMs = fim - inicio
  const diffMins = Math.floor(diffMs / 60000)
  
  const horas = Math.floor(diffMins / 60)
  const minutos = diffMins % 60
  
  if (horas === 0) return `${minutos}min`
  return `${horas}h ${minutos}min`
}

const getCurrentDateTime = () => {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const localDate = new Date(now.getTime() - (offset * 60 * 1000))
  return localDate.toISOString().slice(0, 16)
}

const setHoraAtual = () => {
  formRegistro.value.entrada = getCurrentDateTime()
}

const getLocalTimestamp = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// Fetch Data
const fetchRegistros = async () => {
  loading.value = true
  try {
    const seteDiasAtras = new Date()
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7)
    seteDiasAtras.setHours(0, 0, 0, 0)

    let query = supabase
      .from('registros_portaria')
      .select(`
        *,
        colaborador:colaboradores(*),
        veiculo:veiculos_colaboradores(*)
      `)
      .gte('entrada', seteDiasAtras.toISOString())
      .order('entrada', { ascending: false })

    const { data, error } = await query

    if (error) throw error
    registros.value = data || []
  } catch (error) {
    console.error('Erro ao carregar registros:', error)
    toast.error('Erro ao carregar registros')
  } finally {
    loading.value = false
  }
}

const carregarTodos = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('registros_portaria')
      .select(`
        *,
        colaborador:colaboradores(*),
        veiculo:veiculos_colaboradores(*)
      `)
      .order('entrada', { ascending: false })
      .limit(100)

    if (error) throw error
    registros.value = data || []
  } catch (error) {
    console.error('Erro ao carregar todos registros:', error)
    toast.error('Erro ao carregar registros')
  } finally {
    loading.value = false
  }
}

const fetchColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .order('nome')

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
  }
}

const fetchVeiculos = async () => {
  try {
    const { data, error } = await supabase
      .from('veiculos_colaboradores')
      .select('*')

    if (error) throw error
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
  }
}

// Busca
const buscarColaboradores = () => {
  if (searchColaborador.value.length > 0) {
    showColaboradoresList.value = true
  }
}

const buscarVeiculos = () => {
  if (searchVeiculo.value.length > 0) {
    showVeiculosList.value = true
  }
}

// Seleção
const selecionarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  formRegistro.value.colaborador_id = colab.id
  searchColaborador.value = colab.nome
  showColaboradoresList.value = false
}

const removerColaborador = () => {
  colaboradorSelecionado.value = null
  formRegistro.value.colaborador_id = null
  searchColaborador.value = ''
  
  // Também remove o veículo
  veiculoSelecionado.value = null
  formRegistro.value.veiculo_id = null
  searchVeiculo.value = ''
}

const selecionarVeiculo = (veiculo) => {
  veiculoSelecionado.value = veiculo
  formRegistro.value.veiculo_id = veiculo.id
  searchVeiculo.value = `${veiculo.tipo} - ${veiculo.placa}`
  showVeiculosList.value = false
}

const removerVeiculo = () => {
  veiculoSelecionado.value = null
  formRegistro.value.veiculo_id = null
  searchVeiculo.value = ''
}

// Modal Actions
const abrirModalRegistro = () => {
  showModalRegistro.value = true
  setHoraAtual()
}

const closeModalRegistro = () => {
  showModalRegistro.value = false
  resetForm()
}

const resetForm = () => {
  formRegistro.value = {
    colaborador_id: null,
    veiculo_id: null,
    portaria: '',
    entrada: '',
    observacao: ''
  }
  colaboradorSelecionado.value = null
  veiculoSelecionado.value = null
  searchColaborador.value = ''
  searchVeiculo.value = ''
  showColaboradoresList.value = false
  showVeiculosList.value = false
}

// CRUD
const salvarRegistro = async () => {
  if (!formRegistro.value.colaborador_id) {
    toast.warning('Selecione um colaborador')
    return
  }

  if (!formRegistro.value.portaria) {
    toast.warning('Selecione uma portaria')
    return
  }

  saving.value = true
  
  try {
    const dataEntrada = formRegistro.value.entrada 
      ? new Date(formRegistro.value.entrada).toISOString()
      : new Date().toISOString()

    const registro = {
      colaborador_id: formRegistro.value.colaborador_id,
      veiculo_id: formRegistro.value.veiculo_id || null,
      portaria: formRegistro.value.portaria,
      entrada: dataEntrada,
      observacao: formRegistro.value.observacao || null
    }

    const { error } = await supabase
      .from('registros_portaria')
      .insert([registro])

    if (error) throw error

    toast.success('✅ Entrada registrada com sucesso!')
    closeModalRegistro()
    await fetchRegistros()
  } catch (error) {
    console.error('Erro ao salvar registro:', error)
    toast.error('Erro ao salvar registro')
  } finally {
    saving.value = false
  }
}

const registrarSaidaAlmoco = async (id) => {
  try {
    const { error } = await supabase
      .from('registros_portaria')
      .update({ 
        saida_almoco: getLocalTimestamp()
      })
      .eq('id', id)

    if (error) throw error

    toast.success('🍽️ Saída para almoço registrada')
    await fetchRegistros()
  } catch (error) {
    console.error('Erro:', error)
    toast.error('Erro ao registrar saída para almoço')
  }
}

const registrarRetornoAlmoco = async (id) => {
  try {
    const { error } = await supabase
      .from('registros_portaria')
      .update({ 
        retorno_almoco: getLocalTimestamp()
      })
      .eq('id', id)

    if (error) throw error

    toast.success('↩️ Retorno do almoço registrado')
    await fetchRegistros()
  } catch (error) {
    console.error('Erro:', error)
    toast.error('Erro ao registrar retorno do almoço')
  }
}

const registrarSaida = async (id) => {
  try {
    const { error } = await supabase
      .from('registros_portaria')
      .update({ 
        saida: getLocalTimestamp()
      })
      .eq('id', id)

    if (error) throw error

    toast.success('👋 Saída registrada com sucesso')
    await fetchRegistros()
  } catch (error) {
    console.error('Erro:', error)
    toast.error('Erro ao registrar saída')
  }
}

const verDetalhes = (registro) => {
  registroDetalhes.value = registro
  showModalDetalhes.value = true
}

// Lifecycle
onMounted(async () => {
  await Promise.all([
    fetchRegistros(),
    fetchColaboradores(),
    fetchVeiculos()
  ])
})

// Fechar dropdowns ao clicar fora
watch([showColaboradoresList, showVeiculosList], () => {
  const handleClick = (e) => {
    if (!e.target.closest('.search-field')) {
      showColaboradoresList.value = false
      showVeiculosList.value = false
    }
  }
  document.addEventListener('click', handleClick)
  return () => document.removeEventListener('click', handleClick)
})
</script>
