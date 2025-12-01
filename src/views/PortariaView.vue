<template>
  <AppLayout>
    <div class="portaria-view">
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

      <div v-if="loading" class="loading">Carregando registros...</div>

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
                    @click="abrirModalSaidaManual(registro)"
                    class="btn-action manual"
                    title="Registrar saída manual"
                  >
                    📝 Manual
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

      <!-- MODAL REGISTRAR ENTRADA -->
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

            <!-- ✅ BUSCA INTELIGENTE: NOME OU PLACA -->
            <div class="form-group">
              <label>Colaborador *</label>
              <div class="search-field">
                <input
                  v-model="searchColaborador"
                  type="text"
                  placeholder="🔍 Digite nome ou placa do veículo..."
                  class="form-input"
                  @input="buscarColaboradores"
                  @focus="showColaboradoresList = true"
                  :disabled="!!formRegistro.colaborador_id"
                />
                
                <div v-if="showColaboradoresList && colaboradoresFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="item in colaboradoresFiltrados"
                    :key="item.id"
                    @click="selecionarColaborador(item.colaborador, item.veiculo)"
                    class="dropdown-item"
                    :class="{ 'dropdown-item-com-veiculo': item.veiculo }"
                  >
                    <div class="dropdown-avatar">
                      <template v-if="item.colaborador.foto_url">
                        <img
                          :src="item.colaborador.foto_url"
                          alt="Foto do colaborador"
                        />
                      </template>
                      <template v-else>
                        <span>{{ getInitials(item.colaborador.nome) }}</span>
                      </template>
                    </div>
                    <div class="dropdown-info">
                      <strong>{{ item.colaborador.nome }}</strong>
                      <small v-if="!item.veiculo">{{ item.colaborador.departamento || 'Sem departamento' }}</small>
                      <small v-else class="veiculo-encontrado">
                        🚗 {{ item.veiculo.placa }} - {{ item.veiculo.tipo }}
                        <span class="badge-placa">Via Placa</span>
                      </small>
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
                  placeholder="🔍 Digite placa, tipo, modelo ou marca..."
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
                    class="dropdown-item dropdown-item-veiculo"
                  >
                    <div class="dropdown-veiculo-icon">
                      {{ getVeiculoIcon(veiculo.tipo) }}
                    </div>
                    <div class="dropdown-info">
                      <strong>🚗 {{ veiculo.placa }} - {{ veiculo.tipo }}</strong>
                      <small>{{ veiculo.marca }} {{ veiculo.modelo }} • {{ veiculo.cor }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.veiculo_id" class="selected-item selected-veiculo">
                  <div class="selected-veiculo-info">
                    <span class="veiculo-badge">
                      {{ getVeiculoIcon(veiculoSelecionado?.tipo) }}
                    </span>
                    <div class="veiculo-details">
                      <strong>{{ veiculoSelecionado?.placa }}</strong>
                      <small>{{ veiculoSelecionado?.marca }} {{ veiculoSelecionado?.modelo }} - {{ veiculoSelecionado?.cor }}</small>
                    </div>
                  </div>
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

      <!-- MODAL DETALHES -->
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

      <ModalSaidaManual
        :is-open="showModalSaidaManual"
        :registro="registroSaidaManual"
        @close="showModalSaidaManual = false"
        @success="fetchRegistros"
      />

      <RelatorioModal
        v-if="showModalRelatorio"
        @close="showModalRelatorio = false"
      />
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import ColaboradorSearchField from '@/components/ColaboradorSearchField.vue'
import { supabase } from '@/config/supabase'
import { useToast } from 'vue-toastification'
import RelatorioModal from '@/components/modals/RelatorioModal.vue'
import ModalSaidaManual from '@/components/modals/ModalSaidaManual.vue'

const toast = useToast()
const router = useRouter()

const loading = ref(false)
const saving = ref(false)
const registros = ref([])
const colaboradores = ref([])
const veiculos = ref([])
const abaAtiva = ref('presentes')
const searchQuery = ref('')
const filterPortaria = ref('')

const showModalRegistro = ref(false)
const showModalDetalhes = ref(false)
const showModalRelatorio = ref(false)
const showModalSaidaManual = ref(false)
const registroDetalhes = ref(null)
const registroSaidaManual = ref(null)

const searchColaborador = ref('')
const showColaboradoresList = ref(false)
const colaboradorSelecionado = ref(null)
const searchVeiculo = ref('')
const showVeiculosList = ref(false)
const veiculoSelecionado = ref(null)

const formRegistro = ref({
  colaborador_id: null,
  veiculo_id: null,
  portaria: '',
  entrada: '',
  observacao: ''
})

let realtimeChannel = null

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

// ✅ BUSCA INTELIGENTE: NOME OU PLACA DO VEÍCULO
const colaboradoresFiltrados = computed(() => {
  if (!searchColaborador.value) {
    return colaboradores.value.slice(0, 10).map(c => ({
      id: c.id,
      colaborador: c,
      veiculo: null
    }))
  }
  
  const query = searchColaborador.value.toLowerCase()
  const resultados = []
  
  // 1. Buscar por NOME ou MATRÍCULA do colaborador
  const porNome = colaboradores.value.filter(c =>
    c.nome?.toLowerCase().includes(query) ||
    c.matricula?.toLowerCase().includes(query)
  )
  
  porNome.forEach(c => {
    resultados.push({
      id: `colab-${c.id}`,
      colaborador: c,
      veiculo: null
    })
  })
  
  // 2. Buscar por PLACA do veículo
  const porPlaca = veiculos.value.filter(v =>
    v.placa?.toLowerCase().includes(query) ||
    v.tipo?.toLowerCase().includes(query)
  )
  
  porPlaca.forEach(v => {
    const colaborador = colaboradores.value.find(c => c.id === v.colaborador_id)
    if (colaborador && !resultados.some(r => r.colaborador.id === colaborador.id)) {
      resultados.push({
        id: `veiculo-${v.id}`,
        colaborador: colaborador,
        veiculo: v
      })
    }
  })
  
  return resultados.slice(0, 10)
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
    v.tipo?.toLowerCase().includes(query) ||
    v.modelo?.toLowerCase().includes(query) ||
    v.marca?.toLowerCase().includes(query) ||
    v.cor?.toLowerCase().includes(query)
  )
})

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
      .eq('filial', 'MATRIZ')
      .eq('situacao', 'ATIVO')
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

// ✅ SELEÇÃO INTELIGENTE: COM OU SEM VEÍCULO
const selecionarColaborador = (colab, veiculo = null) => {
  colaboradorSelecionado.value = colab
  formRegistro.value.colaborador_id = colab.id
  searchColaborador.value = colab.nome
  showColaboradoresList.value = false
  
  // Se encontrou via placa, selecionar o veículo automaticamente
  if (veiculo) {
    veiculoSelecionado.value = veiculo
    formRegistro.value.veiculo_id = veiculo.id
    searchVeiculo.value = `${veiculo.placa} - ${veiculo.tipo}`
    toast.success(`✅ Veículo ${veiculo.placa} selecionado automaticamente!`)
  }
}

const removerColaborador = () => {
  colaboradorSelecionado.value = null
  formRegistro.value.colaborador_id = null
  searchColaborador.value = ''
  
  veiculoSelecionado.value = null
  formRegistro.value.veiculo_id = null
  searchVeiculo.value = ''
}

const selecionarVeiculo = (veiculo) => {
  veiculoSelecionado.value = veiculo
  formRegistro.value.veiculo_id = veiculo.id
  searchVeiculo.value = `${veiculo.placa} - ${veiculo.tipo}`
  showVeiculosList.value = false
}

const removerVeiculo = () => {
  veiculoSelecionado.value = null
  formRegistro.value.veiculo_id = null
  searchVeiculo.value = ''
}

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
    let dataEntrada
    if (formRegistro.value.entrada) {
      dataEntrada = formRegistro.value.entrada.replace('T', ' ') + ':00'
    } else {
      dataEntrada = getLocalTimestamp()
    }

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

const abrirModalSaidaManual = (registro) => {
  registroSaidaManual.value = registro
  showModalSaidaManual.value = true
}

const setupRealtime = () => {
  realtimeChannel = supabase
    .channel('portaria-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'registros_portaria'
      },
      (payload) => {
        console.log('🔔 Atualização em tempo real:', payload.eventType)
        
        fetchRegistros()
        
        if (payload.eventType === 'INSERT') {
          toast.success('➕ Nova entrada registrada!')
        } else if (payload.eventType === 'UPDATE') {
          const data = payload.new
          if (data.saida) {
            toast.info('👋 Saída registrada!')
          } else if (data.saida_almoco && !data.retorno_almoco) {
            toast.info('🍽️ Saída para almoço!')
          } else if (data.retorno_almoco) {
            toast.info('↩️ Retorno do almoço!')
          }
        }
      }
    )
    .subscribe()
}

onMounted(async () => {
  await Promise.all([
    fetchRegistros(),
    fetchColaboradores(),
    fetchVeiculos()
  ])
  
  setupRealtime()
})

onUnmounted(() => {
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel)
  }
})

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

<style scoped>
.portaria-view {
  max-width: 1600px;
  margin: 0 auto;
  padding: 24px;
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

.header-buttons {
  display: flex;
  gap: 12px;
}

.btn-export {
  padding: 12px 24px;
  background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-export:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(52, 152, 219, 0.4);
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
  flex-wrap: wrap;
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
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  color: #7f8c8d;
  font-size: 18px;
}

.table-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
}

.registros-table {
  width: 100%;
  border-collapse: collapse;
}

.registros-table thead {
  background: #f8f9fa;
  border-bottom: 2px solid #ecf0f1;
}

.registros-table th {
  padding: 16px;
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.registros-table td {
  padding: 16px;
  border-bottom: 1px solid #ecf0f1;
}

.registros-table tbody tr:hover {
  background: #f8f9fa;
}

.status-badge {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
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
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 18px;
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
  font-size: 15px;
}

.colaborador-info small {
  color: #7f8c8d;
  font-size: 13px;
}

.veiculo-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.text-muted {
  color: #95a5a6;
}

.badge-portaria {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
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
  font-size: 14px;
}

.datetime-cell small {
  color: #7f8c8d;
  font-size: 13px;
}

.almoco-saida,
.almoco-retorno {
  font-size: 12px;
  padding: 4px 0;
}

.text-present {
  color: #27ae60;
  font-weight: 600;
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
  background: #fff3cd;
  color: #856404;
}

.btn-action.almoco:hover {
  background: #ffc107;
  color: white;
}

.btn-action.retorno {
  background: #d4edda;
  color: #155724;
}

.btn-action.retorno:hover {
  background: #28a745;
  color: white;
}

.btn-action.saida {
  background: #f8d7da;
  color: #721c24;
}

.btn-action.saida:hover {
  background: #dc3545;
  color: white;
}

.btn-action.manual {
  background: #ffeaa7;
  color: #d63031;
}

.btn-action.manual:hover {
  background: #fdcb6e;
  color: white;
}

.btn-action.detalhes {
  background: #e3f2fd;
  color: #1976d2;
}

.btn-action.detalhes:hover {
  background: #2196f3;
  color: white;
}

.empty-table {
  padding: 60px 20px;
  text-align: center;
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
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-content.modal-with-photo {
  max-width: 800px;
}

.modal-header {
  padding: 24px;
  border-bottom: 2px solid #ecf0f1;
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
  color: #e74c3c;
}

.modal-form {
  padding: 24px;
}

.colaborador-preview {
  display: flex;
  gap: 24px;
  padding: 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  margin-bottom: 24px;
  color: white;
}

.foto-container {
  flex-shrink: 0;
}

.foto-colaborador,
.foto-placeholder {
  width: 120px;
  height: 120px;
  border-radius: 12px;
  object-fit: cover;
  border: 4px solid rgba(255, 255, 255, 0.3);
}

.foto-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.2);
}

.colaborador-details {
  flex: 1;
}

.colaborador-details h3 {
  margin: 0 0 16px 0;
  font-size: 24px;
}

.info-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  font-weight: 600;
  opacity: 0.9;
}

.info-text {
  opacity: 0.8;
}

.status-badge-small {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.3);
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

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  box-sizing: border-box;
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
  transition: all 0.2s;
}

.dropdown-item:hover {
  background: #f8f9fa;
}

.dropdown-item:last-child {
  border-bottom: none;
}

/* ✅ ESTILO ESPECIAL: ITEM ENCONTRADO POR PLACA */
.dropdown-item-com-veiculo {
  background: linear-gradient(90deg, #fff5e6 0%, #ffffff 100%);
  border-left: 3px solid #f39c12;
}

.dropdown-item-com-veiculo:hover {
  background: linear-gradient(90deg, #ffe6cc 0%, #fff5e6 100%);
}

.veiculo-encontrado {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #e67e22 !important;
  font-weight: 600;
}

.badge-placa {
  display: inline-block;
  padding: 2px 8px;
  background: #f39c12;
  color: white;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.dropdown-item-veiculo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #ecf0f1;
  transition: all 0.2s;
}

.dropdown-item-veiculo:hover {
  background: linear-gradient(90deg, #f8f9fa 0%, #e8f4f8 100%);
  border-left: 3px solid #f39c12;
}

.dropdown-veiculo-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.selected-veiculo {
  background: linear-gradient(135deg, #fff5e6 0%, #ffe6cc 100%);
  border: 2px solid #f39c12;
}

.selected-veiculo-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.veiculo-badge {
  font-size: 24px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(243, 156, 18, 0.15);
  border-radius: 8px;
  flex-shrink: 0;
}

.veiculo-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.veiculo-details strong {
  color: #2c3e50;
  font-size: 15px;
  font-weight: 600;
}

.veiculo-details small {
  color: #7f8c8d;
  font-size: 13px;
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

@media (max-width: 768px) {
  .portaria-view {
    padding: 16px;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .header-buttons {
    flex-direction: column;
    width: 100%;
  }

  .btn-export,
  .btn-primary {
    width: 100%;
  }

  .tabs {
    flex-direction: column;
  }

  .filters {
    flex-direction: column;
  }

  .table-container {
    overflow-x: auto;
  }

  .registros-table {
    min-width: 800px;
  }

  .colaborador-preview {
    flex-direction: column;
    text-align: center;
    align-items: center;
  }

  .action-buttons {
    flex-direction: column;
  }

  .btn-action {
    width: 100%;
  }
  
  .dropdown-veiculo-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
  }

  .veiculo-badge {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }
}
</style>