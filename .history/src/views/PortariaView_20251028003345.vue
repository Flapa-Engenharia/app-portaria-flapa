<template>
  <AppLayout>
    <div class="portaria-view">
      <div class="header">
        <h1>Controle de Portaria</h1>
        <button @click="abrirModalRegistro" class="btn-primary">
          ↓ Registrar Entrada
        </button>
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
            @click="mudarAba('presentes')"
          >
            🟢 Presentes ({{ registrosAbertos.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'hoje' }]"
            @click="mudarAba('hoje')"
          >
            📅 Hoje ({{ registros.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'todos' }]"
            @click="mudarAba('todos')"
          >
            📋 Todos
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'almoco' }]"
            @click="mudarAba('almoco')"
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
              </div>
              
              <div v-if="colaboradorSelecionado" class="selected-item">
                <strong>{{ colaboradorSelecionado.nome }}</strong>
                <button type="button" @click="removerColaborador" class="btn-remove">×</button>
              </div>
            </div>

            <div class="form-group">
              <label>
                Veículo
                <span class="field-hint">(opcional)</span>
              </label>
              <div class="search-field">
                <input
                  v-model="searchVeiculo"
                  type="text"
                  placeholder="Digite a placa..."
                  class="form-input"
                  @input="buscarVeiculos"
                  @focus="showVeiculosList = true"
                  :disabled="!!formRegistro.veiculo_id"
                />
                
                <div v-if="showVeiculosList && veiculosFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="veiculo in veiculosFiltrados"
                    :key="veiculo.id"
                    @click="selecionarVeiculo(veiculo)"
                    class="dropdown-item"
                  >
                    <div class="dropdown-avatar">
                      {{ getVeiculoIcon(veiculo.tipo) }}
                    </div>
                    <div class="dropdown-info">
                      <strong>{{ veiculo.placa }}</strong>
                      <small>{{ veiculo.tipo }} - {{ veiculo.modelo }}</small>
                    </div>
                  </div>
                </div>
              </div>
              
              <div v-if="veiculoSelecionado" class="selected-item">
                <strong>{{ veiculoSelecionado.placa }} - {{ veiculoSelecionado.tipo }}</strong>
                <button type="button" @click="removerVeiculo" class="btn-remove">×</button>
              </div>
            </div>

            <div class="form-group">
              <label>Portaria *</label>
              <select v-model="formRegistro.portaria" class="form-input">
                <option value="Administrativo">Administrativo</option>
                <option value="Manutenção">Manutenção</option>
              </select>
            </div>

            <div class="form-group">
              <label>Data e Hora de Entrada *</label>
              <input
                v-model="formRegistro.entrada"
                type="datetime-local"
                class="form-input datetime-input"
                required
              />
              <button type="button" @click="setHoraAtual" class="btn-hora-atual">
                🕐 Usar Hora Atual
              </button>
            </div>

            <div class="form-group">
              <label>
                Observação
                <span class="field-hint">(opcional)</span>
              </label>
              <textarea
                v-model="formRegistro.observacao"
                class="form-input"
                rows="3"
                placeholder="Observações adicionais..."
              ></textarea>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModalRegistro" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="!formRegistro.colaborador_id">
                Registrar Entrada
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Detalhes -->
      <div v-if="showModalDetalhes" class="modal-overlay" @click="closeModalDetalhes">
        <div class="modal-content modal-detalhes" @click.stop>
          <div class="modal-header">
            <h2>Detalhes do Registro</h2>
            <button @click="closeModalDetalhes" class="btn-close">×</button>
          </div>

          <div class="detalhes-content" v-if="registroDetalhes">
            <div class="detalhe-row">
              <span class="label">Colaborador:</span>
              <span class="value">{{ registroDetalhes.colaborador?.nome }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Veículo:</span>
              <span class="value">{{ registroDetalhes.veiculo?.placa || 'Sem veículo' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Portaria:</span>
              <span class="value">{{ registroDetalhes.portaria }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Entrada:</span>
              <span class="value">
                {{ formatDate(registroDetalhes.entrada) }} às {{ formatTime(registroDetalhes.entrada) }}
              </span>
            </div>
            <div class="detalhe-row" v-if="registroDetalhes.saida_almoco">
              <span class="label">Saída Almoço:</span>
              <span class="value">{{ formatTime(registroDetalhes.saida_almoco) }}</span>
            </div>
            <div class="detalhe-row" v-if="registroDetalhes.retorno_almoco">
              <span class="label">Retorno Almoço:</span>
              <span class="value">{{ formatTime(registroDetalhes.retorno_almoco) }}</span>
            </div>
            <div class="detalhe-row" v-if="registroDetalhes.saida">
              <span class="label">Saída:</span>
              <span class="value">
                {{ formatDate(registroDetalhes.saida) }} às {{ formatTime(registroDetalhes.saida) }}
              </span>
            </div>
            <div class="detalhe-row">
              <span class="label">Tempo Total:</span>
              <span class="value">{{ calcularTempo(registroDetalhes.entrada, registroDetalhes.saida) }}</span>
            </div>
            <div class="detalhe-row" v-if="registroDetalhes.observacao">
              <span class="label">Observação:</span>
              <span class="value">{{ registroDetalhes.observacao }}</span>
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
import axios from 'axios'

// Estados
const loading = ref(false)
const registros = ref([])
const registrosTodos = ref([])
const colaboradores = ref([])
const veiculos = ref([])
const abaAtiva = ref('presentes')
const searchQuery = ref('')
const filterPortaria = ref('')

// Estados dos modais
const showModalRegistro = ref(false)
const showModalDetalhes = ref(false)
const registroDetalhes = ref(null)
const showColaboradoresList = ref(false)
const showVeiculosList = ref(false)

// Form
const formRegistro = ref({
  colaborador_id: null,
  veiculo_id: null,
  portaria: 'Administrativo',
  entrada: '',
  observacao: ''
})

const searchColaborador = ref('')
const searchVeiculo = ref('')
const colaboradorSelecionado = ref(null)
const veiculoSelecionado = ref(null)

let autoRefreshInterval = null

// Computed
const pessoasPresentes = computed(() => {
  return registros.value.filter(r => !r.saida).length
})

const totalRegistrosHoje = computed(() => {
  return registros.value.length
})

const registrosAbertos = computed(() => {
  return registros.value.filter(r => !r.saida)
})

const registrosAlmoco = computed(() => {
  return registros.value.filter(r => 
    (r.saida_almoco && !r.retorno_almoco) || 
    (r.saida_almoco && r.retorno_almoco)
  )
})

const registrosFiltrados = computed(() => {
  let dados = []
  
  switch (abaAtiva.value) {
    case 'presentes':
      dados = registrosAbertos.value
      break
    case 'hoje':
      dados = registros.value
      break
    case 'todos':
      dados = registrosTodos.value
      break
    case 'almoco':
      dados = registrosAlmoco.value
      break
    default:
      dados = registros.value
  }

  // Aplicar filtros
  if (searchQuery.value) {
    dados = dados.filter(r => 
      r.colaborador?.nome?.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
  }

  if (filterPortaria.value) {
    dados = dados.filter(r => r.portaria === filterPortaria.value)
  }

  return dados
})

const colaboradoresFiltrados = computed(() => {
  if (!searchColaborador.value) return []
  
  return colaboradores.value.filter(c =>
    c.nome.toLowerCase().includes(searchColaborador.value.toLowerCase()) ||
    c.matricula?.includes(searchColaborador.value)
  ).slice(0, 10)
})

const veiculosFiltrados = computed(() => {
  if (!searchVeiculo.value) return []
  
  return veiculos.value.filter(v =>
    v.placa.toLowerCase().includes(searchVeiculo.value.toLowerCase()) ||
    v.tipo.toLowerCase().includes(searchVeiculo.value.toLowerCase())
  ).slice(0, 10)
})

// Métodos principais
const carregarRegistrosHoje = async () => {
  loading.value = true
  try {
    const response = await axios.get('/api/portaria/registros/hoje')
    registros.value = response.data
  } catch (error) {
    console.error('Erro ao carregar registros:', error)
  } finally {
    loading.value = false
  }
}

const carregarTodos = async () => {
  if (registrosTodos.value.length > 0) return
  
  loading.value = true
  try {
    const response = await axios.get('/api/portaria/registros')
    registrosTodos.value = response.data
  } catch (error) {
    console.error('Erro ao carregar todos os registros:', error)
  } finally {
    loading.value = false
  }
}

const mudarAba = async (aba) => {
  abaAtiva.value = aba
  
  if (aba === 'todos' && registrosTodos.value.length === 0) {
    await carregarTodos()
  }
}

const buscarColaboradores = async () => {
  if (searchColaborador.value.length < 2) {
    colaboradores.value = []
    return
  }

  try {
    const response = await axios.get('/api/colaboradores/buscar', {
      params: { query: searchColaborador.value }
    })
    colaboradores.value = response.data
  } catch (error) {
    console.error('Erro ao buscar colaboradores:', error)
  }
}

const buscarVeiculos = async () => {
  if (searchVeiculo.value.length < 2) {
    veiculos.value = []
    return
  }

  try {
    const response = await axios.get('/api/veiculos/buscar', {
      params: { query: searchVeiculo.value }
    })
    veiculos.value = response.data
  } catch (error) {
    console.error('Erro ao buscar veículos:', error)
  }
}

const selecionarColaborador = (colaborador) => {
  colaboradorSelecionado.value = colaborador
  formRegistro.value.colaborador_id = colaborador.id
  showColaboradoresList.value = false
  searchColaborador.value = colaborador.nome
}

const selecionarVeiculo = (veiculo) => {
  veiculoSelecionado.value = veiculo
  formRegistro.value.veiculo_id = veiculo.id
  showVeiculosList.value = false
  searchVeiculo.value = veiculo.placa
}

const removerColaborador = () => {
  colaboradorSelecionado.value = null
  formRegistro.value.colaborador_id = null
  searchColaborador.value = ''
}

const removerVeiculo = () => {
  veiculoSelecionado.value = null
  formRegistro.value.veiculo_id = null
  searchVeiculo.value = ''
}

const abrirModalRegistro = () => {
  showModalRegistro.value = true
  const now = new Date()
  formRegistro.value.entrada = now.toISOString().slice(0, 16)
}

const closeModalRegistro = () => {
  showModalRegistro.value = false
  resetForm()
}

const resetForm = () => {
  formRegistro.value = {
    colaborador_id: null,
    veiculo_id: null,
    portaria: 'Administrativo',
    entrada: '',
    observacao: ''
  }
  colaboradorSelecionado.value = null
  veiculoSelecionado.value = null
  searchColaborador.value = ''
  searchVeiculo.value = ''
}

const salvarRegistro = async () => {
  if (!formRegistro.value.colaborador_id) {
    alert('Selecione um colaborador')
    return
  }

  if (!formRegistro.value.entrada) {
    alert('Informe a data e hora de entrada')
    return
  }

  try {
    await axios.post('/api/portaria/registros', formRegistro.value)
    await carregarRegistrosHoje()
    closeModalRegistro()
  } catch (error) {
    console.error('Erro ao salvar registro:', error)
    alert('Erro ao salvar registro')
  }
}

const registrarSaidaAlmoco = async (id) => {
  if (!confirm('Confirma a saída para o almoço?')) return

  try {
    await axios.patch(`/api/portaria/registros/${id}/saida-almoco`)
    await carregarRegistrosHoje()
  } catch (error) {
    console.error('Erro ao registrar saída para almoço:', error)
  }
}

const registrarRetornoAlmoco = async (id) => {
  if (!confirm('Confirma o retorno do almoço?')) return

  try {
    await axios.patch(`/api/portaria/registros/${id}/retorno-almoco`)
    await carregarRegistrosHoje()
  } catch (error) {
    console.error('Erro ao registrar retorno do almoço:', error)
  }
}

const registrarSaida = async (id) => {
  if (!confirm('Confirma a saída final?')) return

  try {
    await axios.patch(`/api/portaria/registros/${id}/saida`)
    await carregarRegistrosHoje()
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
  }
}

const verDetalhes = (registro) => {
  registroDetalhes.value = registro
  showModalDetalhes.value = true
}

const closeModalDetalhes = () => {
  showModalDetalhes.value = false
  registroDetalhes.value = null
}

// Helpers
const getInitials = (nome) => {
  if (!nome) return '?'
  return nome.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

const getVeiculoIcon = (tipo) => {
  const icons = {
    'Carro': '🚗',
    'Moto': '🏍️',
    'Caminhão': '🚚',
    'Van': '🚐'
  }
  return icons[tipo] || '🚙'
}

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('pt-BR')
}

const formatTime = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

const calcularTempo = (entrada, saida) => {
  if (!entrada) return '-'
  
  const fim = saida ? new Date(saida) : new Date()
  const inicio = new Date(entrada)
  const diff = fim - inicio
  
  const horas = Math.floor(diff / (1000 * 60 * 60))
  const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  
  return `${horas}h${minutos}min`
}

const setHoraAtual = () => {
  const now = new Date()
  formRegistro.value.entrada = now.toISOString().slice(0, 16)
}

const startAutoRefresh = () => {
  autoRefreshInterval = setInterval(() => {
    if (abaAtiva.value === 'hoje' || abaAtiva.value === 'presentes') {
      carregarRegistrosHoje()
    }
  }, 60000)
}

const stopAutoRefresh = () => {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval)
  }
}

// Lifecycle
onMounted(async () => {
  await carregarRegistrosHoje()
  startAutoRefresh()
})

onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<style scoped>
.portaria-view {
  padding: 24px;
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
  font-size: 32px;
  font-weight: 700;
  color: #2c3e50;
  margin: 0;
}

.btn-primary {
  padding: 14px 28px;
  background: linear-gradient(135deg, #2ecc71 0%, #27ae60 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(46, 204, 113, 0.3);
  transition: all 0.2s;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(46, 204, 113, 0.4);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  padding: 24px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-card.presentes {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-left: 5px solid #5a67d8;
}

.stat-card.registros {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-left: 5px solid #ec4899;
}

.stat-icon {
  font-size: 48px;
  line-height: 1;
}

.stat-content h3 {
  font-size: 36px;
  font-weight: 700;
  color: white;
  margin: 0 0 4px 0;
}

.stat-content p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

.controls {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.tab {
  padding: 12px 24px;
  background: #f8f9fa;
  border: 2px solid transparent;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  color: #6c757d;
  cursor: pointer;
  transition: all 0.2s;
}

.tab:hover {
  background: #e9ecef;
}

.tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #5a67d8;
}

.filters {
  display: flex;
  gap: 16px;
}

.search-input,
.filter-select {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 10px;
  font-size: 15px;
}

.search-input {
  flex: 1;
}

.filter-select {
  min-width: 200px;
}

.search-input:focus,
.filter-select:focus {
  outline: none;
  border-color: #667eea;
}

.loading {
  text-align: center;
  padding: 60px;
  font-size: 18px;
  color: #7f8c8d;
}

.table-container {
  background: white;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.registros-table {
  width: 100%;
  border-collapse: collapse;
}

.registros-table thead {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.registros-table th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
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
  font-size: 14px;
  color: #2c3e50;
}

.status-badge {
  display: inline-block;
  padding: 6px 14px;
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
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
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
  font-size: 15px;
  color: #2c3e50;
  margin-bottom: 2px;
}

.colaborador-info small {
  color: #7f8c8d;
  font-size: 12px;
}

.veiculo-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.badge-portaria {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}

.badge-portaria.administrativo {
  background: #e3f2fd;
  color: #1565c0;
}

.badge-portaria.manutenção {
  background: #fff3e0;
  color: #e65100;
}

.datetime-cell strong {
  display: block;
  font-size: 14px;
  color: #2c3e50;
  margin-bottom: 2px;
}

.datetime-cell small {
  color: #7f8c8d;
  font-size: 12px;
}

.almoco-saida,
.almoco-retorno {
  font-size: 12px;
  padding: 2px 0;
}

.almoco-saida {
  color: #e67e22;
}

.almoco-retorno {
  color: #27ae60;
}

.text-present {
  color: #27ae60;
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
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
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
  background: #ffeeba;
}

.btn-action.retorno {
  background: #d4edda;
  color: #155724;
}

.btn-action.retorno:hover {
  background: #c3e6cb;
}

.btn-action.saida {
  background: #f8d7da;
  color: #721c24;
}

.btn-action.saida:hover {
  background: #f5c6cb;
}

.btn-action.detalhes {
  background: #e3f2fd;
  color: #1565c0;
}

.btn-action.detalhes:hover {
  background: #bbdefb;
}

.empty-table {
  text-align: center;
  padding: 60px;
  color: #7f8c8d;
  font-size: 16px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: white;
  border-radius: 20px;
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-with-photo {
  max-width: 800px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 2px solid #ecf0f1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 20px 20px 0 0;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: white;
}

.btn-close {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.btn-close:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

.modal-form {
  padding: 24px;
}

.colaborador-preview {
  display: flex;
  gap: 24px;
  padding: 24px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 16px;
  margin-bottom: 24px;
  align-items: flex-start;
}

.foto-container {
  flex-shrink: 0;
}

.foto-colaborador,
.foto-placeholder {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.foto-placeholder {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  font-weight: 700;
}

.colaborador-details {
  flex: 1;
}

.colaborador-details h3 {
  margin: 0 0 16px 0;
  font-size: 24px;
  color: #2c3e50;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.5);
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 14px;
  color: #5a6c7d;
  font-weight: 500;
}

.info-text {
  font-size: 14px;
  color: #2c3e50;
  font-weight: 600;
}

.status-badge-small {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge-small.ativo {
  background: #d4edda;
  color: #155724;
}

.status-badge-small.férias {
  background: #fff3cd;
  color: #856404;
}

.status-badge-small.afastado {
  background: #f8d7da;
  color: #721c24;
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