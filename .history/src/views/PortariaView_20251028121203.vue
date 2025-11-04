<template>
  <AppLayout>
    <div class="portaria-view">
      <div class="header">
        <h1>Controle de Portaria</h1>
        <button @click="abrirModalRegistro" class="btn-primary">
          ↓ Registrar Entrada
        </button>
      </div>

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
                      <small>{{ colab.departamento }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.colaborador_id && colaboradorSelecionado" class="selected-item">
                  <strong>✓ {{ colaboradorSelecionado.nome }}</strong>
                  <button type="button" @click="limparColaborador" class="btn-remove">×</button>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Veículo (Opcional)</label>
              <select v-model="formRegistro.veiculo_id" class="form-input">
                <option value="">Sem veículo</option>
                <option
                  v-for="veiculo in veiculosDoColaborador"
                  :key="veiculo.id"
                  :value="veiculo.id"
                >
                  {{ veiculo.placa }} - {{ veiculo.modelo }}
                </option>
              </select>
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
                <span class="field-hint">(Ajuste caso o registro não tenha sido feito no momento)</span>
              </label>
              <input
                v-model="formRegistro.dataHoraEntrada"
                type="datetime-local"
                required
                class="form-input datetime-input"
              />
              <button 
                type="button" 
                @click="usarHorarioAtual" 
                class="btn-hora-atual"
              >
                🕐 Usar Horário Atual
              </button>
            </div>

            <div class="form-group">
              <label>Observação</label>
              <textarea
                v-model="formRegistro.observacao"
                rows="3"
                placeholder="Observações..."
                class="form-input"
              ></textarea>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModalRegistro" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving || !formRegistro.colaborador_id">
                {{ saving ? 'Salvando...' : 'Registrar Entrada' }}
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
              <span class="label">Veículo:</span>
              <span class="value">{{ registroDetalhes?.veiculo?.placa || 'Sem veículo' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Portaria:</span>
              <span class="value">{{ registroDetalhes?.portaria }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Entrada:</span>
              <span class="value">{{ formatDateTime(registroDetalhes?.entrada) }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Saída:</span>
              <span class="value">{{ registroDetalhes?.saida ? formatDateTime(registroDetalhes.saida) : 'Presente' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Tempo:</span>
              <span class="value">{{ calcularTempo(registroDetalhes?.entrada, registroDetalhes?.saida) }}</span>
            </div>
            <div v-if="registroDetalhes?.observacao" class="detalhe-row">
              <span class="label">Observação:</span>
              <span class="value">{{ registroDetalhes.observacao }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Criado por:</span>
              <span class="value">{{ registroDetalhes?.criado_por || '-' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import RelatorioModal from '@/components/RelatorioModal.vue'

const authStore = useAuthStore()
const toast = useToast()

// Estados
const registros = ref([])
const colaboradores = ref([])
const veiculos = ref([])
const loading = ref(false)
const saving = ref(false)
const showModalRegistro = ref(false)
const showModalDetalhes = ref(false)
const showColaboradoresList = ref(false)
const abaAtiva = ref('presentes')
const searchQuery = ref('')
const filterPortaria = ref('')
const searchColaborador = ref('')
const colaboradorSelecionado = ref(null)
const registroDetalhes = ref(null)

const formRegistro = ref({
  colaborador_id: null,
  veiculo_id: null,
  portaria: '',
  observacao: '',
  dataHoraEntrada: ''
})

// Computeds
const pessoasPresentes = computed(() => {
  return registros.value.filter(r => !r.saida).length
})

const totalRegistrosHoje = computed(() => {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  return registros.value.filter(r => {
    const dataRegistro = new Date(r.entrada)
    dataRegistro.setHours(0, 0, 0, 0)
    return dataRegistro.getTime() === hoje.getTime()
  }).length
})

const registrosAbertos = computed(() => {
  return registros.value.filter(r => !r.saida)
})

const registrosNoAlmoco = computed(() => {
  return registros.value.filter(r =>
    !!r.saida_almoco &&
    !r.retorno_almoco &&
    !r.saida
  )
})

const registrosFiltrados = computed(() => {
  let filtered = registros.value

  if (abaAtiva.value === 'presentes') {
    filtered = filtered.filter(r => !r.saida)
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

const veiculosDoColaborador = computed(() => {
  if (!formRegistro.value.colaborador_id) return []
  return veiculos.value.filter(v => v.colaborador_id === formRegistro.value.colaborador_id)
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
  return icons[tipo] || '🚗'
}

// ✅ FORMATAÇÃO COM TIMEZONE CORRETO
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

// ✅ FUNÇÃO PARA OBTER DATA/HORA ATUAL NO FORMATO DATETIME-LOCAL
const getCurrentDateTime = () => {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const localDate = new Date(now.getTime() - (offset * 60 * 1000))
  return localDate.toISOString().slice(0, 16)
}

const usarHorarioAtual = () => {
  formRegistro.value.dataHoraEntrada = getCurrentDateTime()
}

// ✅ FUNÇÃO PARA GERAR TIMESTAMP LOCAL (SEM CONVERSÃO UTC)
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
    // ✅ CORRIGIDO: Carrega últimos 7 dias ao invés de só hoje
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
    
    console.log('📊 Registros carregados:', data?.length || 0) // ← DEBUG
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

// Busca e Seleção
const buscarColaboradores = () => {
  if (searchColaborador.value.length === 0) {
    showColaboradoresList.value = false
  } else {
    showColaboradoresList.value = true
  }
}

const selecionarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  formRegistro.value.colaborador_id = colab.id
  searchColaborador.value = colab.nome
  showColaboradoresList.value = false
}

const limparColaborador = () => {
  colaboradorSelecionado.value = null
  formRegistro.value.colaborador_id = null
  formRegistro.value.veiculo_id = null
  searchColaborador.value = ''
}

const abrirModalRegistro = () => {
  formRegistro.value.dataHoraEntrada = getCurrentDateTime()
  showModalRegistro.value = true
}

// ✅ SALVAR REGISTRO - CORRIGIDO DEFINITIVAMENTE
const salvarRegistro = async () => {
  if (!formRegistro.value.colaborador_id) {
    toast.warning('Selecione um colaborador!')
    return
  }

  if (!formRegistro.value.portaria) {
    toast.warning('Selecione uma portaria!')
    return
  }

  saving.value = true

  try {
    // ✅ Converte datetime-local para timestamp PostgreSQL sem timezone
    const dateTimeLocal = formRegistro.value.dataHoraEntrada
    const [datePart, timePart] = dateTimeLocal.split('T')
    const timestampPostgres = `${datePart} ${timePart}:00`
    
    const dados = {
      colaborador_id: formRegistro.value.colaborador_id,
      veiculo_id: formRegistro.value.veiculo_id || null,
      portaria: formRegistro.value.portaria,
      entrada: timestampPostgres,
      observacao: formRegistro.value.observacao || null,
      criado_por: authStore.userName
    }

    const { error } = await supabase
      .from('registros_portaria')
      .insert([dados])

    if (error) throw error

    toast.success('Entrada registrada com sucesso!')
    closeModalRegistro()
    fetchRegistros()
  } catch (error) {
    console.error('Erro ao registrar entrada:', error)
    toast.error('Erro ao registrar entrada: ' + error.message)
  } finally {
    saving.value = false
  }
}

// ✅ REGISTRAR SAÍDA - CORRIGIDO DEFINITIVAMENTE
const registrarSaida = async (registroId) => {
  if (!confirm('Confirmar saída?')) return

  try {
    const localTimestamp = getLocalTimestamp()
    
    const { error } = await supabase
      .from('registros_portaria')
      .update({ saida: localTimestamp })
      .eq('id', registroId)

    if (error) throw error

    toast.success('Saída registrada com sucesso!')
    fetchRegistros()
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
    toast.error('Erro ao registrar saída: ' + error.message)
  }
}

// ✅ REGISTRAR SAÍDA ALMOÇO - CORRIGIDO DEFINITIVAMENTE
const registrarSaidaAlmoco = async (registroId) => {
  if (!confirm('Confirmar saída para almoço?')) return
  
  try {
    const localTimestamp = getLocalTimestamp()
    
    const { error } = await supabase
      .from('registros_portaria')
      .update({ saida_almoco: localTimestamp })
      .eq('id', registroId)
      
    if (error) throw error
    toast.success('Saída para almoço registrada!')
    fetchRegistros()
  } catch (error) {
    console.error('Erro:', error)
    toast.error('Erro ao registrar saída para almoço')
  }
}

// ✅ REGISTRAR RETORNO ALMOÇO - CORRIGIDO DEFINITIVAMENTE
const registrarRetornoAlmoco = async (registroId) => {
  if (!confirm('Confirmar retorno do almoço?')) return
  
  try {
    const localTimestamp = getLocalTimestamp()
    
    const { error } = await supabase
      .from('registros_portaria')
      .update({ retorno_almoco: localTimestamp })
      .eq('id', registroId)
      
    if (error) throw error
    toast.success('Retorno do almoço registrado!')
    fetchRegistros()
  } catch (error) {
    console.error('Erro:', error)
    toast.error('Erro ao registrar retorno do almoço')
  }
}

const verDetalhes = (registro) => {
  registroDetalhes.value = registro
  showModalDetalhes.value = true
}

const closeModalRegistro = () => {
  showModalRegistro.value = false
  limparColaborador()
  formRegistro.value = {
    colaborador_id: null,
    veiculo_id: null,
    portaria: '',
    observacao: '',
    dataHoradataHoraEntrada: getCurrentDateTime()
  }
}

onMounted(() => {
  fetchRegistros()
  fetchColaboradores()
  fetchVeiculos()
})
</script>

<style scoped>
.portaria-view {
  max-width: 1600px;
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
  background: #2ecc71;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: #27ae60;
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

.stat-card.presentes {
  border-left: 4px solid #2ecc71;
}

.stat-card.registros {
  border-left: 4px solid #3498db;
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

.controls {
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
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

.filters {
  display: flex;
  gap: 12px;
}

.search-input,
.filter-select {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
}

.search-input:focus,
.filter-select:focus {
  outline: none;
  border-color: #667eea;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.table-container {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.registros-table {
  width: 100%;
  border-collapse: collapse;
}

.registros-table thead {
  background: #f8f9fa;
}

.registros-table th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  color: #2c3e50;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.registros-table tbody tr {
  border-bottom: 1px solid #ecf0f1;
  transition: background 0.2s;
}

.registros-table tbody tr:hover {
  background: #f8f9fa;
}

.registros-table td {
  padding: 16px;
}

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

.colaborador-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar-large {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.colaborador-info strong {
  display: block;
  color: #2c3e50;
  font-size: 14px;
}

.colaborador-info small {
  color: #7f8c8d;
  font-size: 12px;
}

.veiculo-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge-portaria {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.badge-portaria.administrativo {
  background: #e3f2fd;
  color: #1976d2;
}

.badge-portaria.manutenção {
  background: #fff3e0;
  color: #f57c00;
}

.datetime-cell strong {
  display: block;
  color: #2c3e50;
}

.datetime-cell small {
  color: #7f8c8d;
  font-size: 12px;
}

.text-present {
  color: #2ecc71;
  font-weight: 600;
}

.text-muted {
  color: #95a5a6;
}

.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-action {
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-action.almoco {
  background: #f5e8ff;
  color: #8e44ad;
}

.btn-action.almoco:hover {
  background: #8e44ad;
  color: white;
}

.btn-action.retorno {
  background: #eafaf1;
  color: #27ae60;
}

.btn-action.retorno:hover {
  background: #27ae60;
  color: white;
}

.btn-action.saida {
  background: #fee;
  color: #e74c3c;
}

.btn-action.saida:hover {
  background: #e74c3c;
  color: white;
}

.btn-action.detalhes {
  background: #e3f2fd;
  color: #1976d2;
}

.btn-action.detalhes:hover {
  background: #1976d2;
  color: white;
}

.almoco-saida {
  color: #e67e22;
  font-size: 13px;
  margin-bottom: 4px;
  font-weight: 500;
}

.almoco-retorno {
  color: #27ae60;
  font-size: 13px;
  font-weight: 500;
}

.empty-table {
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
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

.modal-with-photo {
  max-width: 700px;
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

.colaborador-preview {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  margin-bottom: 24px;
  color: white;
}

.foto-container {
  flex-shrink: 0;
}

.foto-colaborador {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.foto-placeholder {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 700;
  color: white;
  border: 4px solid white;
}

.colaborador-details {
  flex: 1;
}

.colaborador-details h3 {
  margin: 0 0 12px 0;
  font-size: 24px;
  color: white;
  font-weight: 700;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  font-weight: 600;
  opacity: 0.9;
  min-width: 120px;
}

.info-text {
  opacity: 0.95;
  font-weight: 500;
}

.status-badge-small {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  display: inline-block;
}

.status-badge-small.ativo {
  background: rgba(46, 204, 113, 0.9);
  color: white;
}

.status-badge-small.inativo {
  background: rgba(231, 76, 60, 0.9);
  color: white;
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

.field-hint {
  display: block;
  font-size: 12px;
  font-weight: normal;
  color: #7f8c8d;
  font-style: italic;
  margin-top: 4px;
}

.datetime-input {
  margin-bottom: 10px;
}

.btn-hora-atual {
  width: 100%;
  padding: 10px 16px;
  background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-hora-atual:hover {
  background: linear-gradient(135deg, #2980b9 0%, #21618c 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
}

.btn-hora-atual:active {
  transform: translateY(0);
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.form-input:disabled {
  background: #f8f9fa;
  cursor: not-allowed;
}

.search-field {
  position: relative;
}

.dropdown-list {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 2px solid #ecf0f1;
  border-top: none;
  border-radius: 0 0 8px 8px;
  max-height: 300px;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #ecf0f1;
}

.dropdown-item:hover {
  background: #f8f9fa;
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
  overflow: hidden;
}

.dropdown-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dropdown-info {
  flex: 1;
}

.dropdown-info strong {
  display: block;
  color: #2c3e50;
  font-size: 14px;
}

.dropdown-info small {
  color: #7f8c8d;
  font-size: 12px;
}

.selected-item {
  margin-top: 12px;
  padding: 12px;
  background: #f0f7ff;
  border: 2px solid #667eea;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.selected-item strong {
  color: #2c3e50;
}

.btn-remove {
  background: #e74c3c;
  color: white;
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-remove:hover {
  background: #c0392b;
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
  background: #2ecc71;
  color: white;
}

.btn-save:hover {
  background: #27ae60;
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-detalhes {
  max-width: 500px;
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

.detalhe-row .label {
  font-weight: 500;
  color: #7f8c8d;
}

.detalhe-row .value {
  font-weight: 600;
  color: #2c3e50;
  text-align: right;
}

@media (max-width: 1200px) {
  .table-container {
    overflow-x: auto;
  }

  .registros-table {
    min-width: 1000px;
  }
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .tabs {
    flex-wrap: wrap;
  }

  .filters {
    flex-direction: column;
  }

  .colaborador-preview {
    flex-direction: column;
    text-align: center;
    align-items: center;
  }

  .colaborador-details h3 {
    font-size: 20px;
  }

  .foto-colaborador,
  .foto-placeholder {
    width: 80px;
    height: 80px;
    font-size: 28px;
  }

  .action-buttons {
    flex-direction: column;
  }

  .btn-action {
    width: 100%;
  }
}
</style>