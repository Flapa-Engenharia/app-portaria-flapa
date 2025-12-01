<template>
  <AppLayout>
    <div class="visitantes-view">
      <div class="header">
        <h1>Controle de Visitantes</h1>
        <div class="header-buttons">
          <button @click="showModalRelatorio = true" class="btn-export">
            📊 Exportar
          </button>
          <button @click="showModalNovo = true" class="btn-primary">
            ➕ Novo Visitante
          </button>
        </div>
      </div>

      <!-- 🏢 FILTRO DE INSTALAÇÃO (NOVO!) -->
      <div class="filtro-instalacao">
        <button
          :class="['filtro-btn', { active: filtroInstalacao === '' }]"
          @click="filtroInstalacao = ''"
        >
          🏭 Todas as Portarias
        </button>
        <button
          :class="['filtro-btn administrativo', { active: filtroInstalacao === 'Administrativo' }]"
          @click="filtroInstalacao = 'Administrativo'"
        >
          🏢 Administrativo
        </button>
        <button
          :class="['filtro-btn manutencao', { active: filtroInstalacao === 'Manutenção' }]"
          @click="filtroInstalacao = 'Manutenção'"
        >
          🔧 Manutenção
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card presentes">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ visitantesPresentes }}</h3>
            <p>Visitantes Presentes</p>
          </div>
        </div>
        <div class="stat-card agendados">
          <div class="stat-icon">📅</div>
          <div class="stat-content">
            <h3>{{ visitantesAgendados }}</h3>
            <p>Agendamentos Hoje</p>
          </div>
        </div>
        <div class="stat-card hoje">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ totalHoje }}</h3>
            <p>Total Hoje</p>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="controls">
        <div class="tabs">
          <button
            :class="['tab', { active: abaAtiva === 'agendados' }]"
            @click="abaAtiva = 'agendados'"
          >
            📅 Agendados ({{ visitantesAgendadosFiltrados.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'presentes' }]"
            @click="abaAtiva = 'presentes'"
          >
            🟢 Presentes ({{ visitantesPresentesFiltrados.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'hoje' }]"
            @click="abaAtiva = 'hoje'"
          >
            📊 Hoje ({{ visitantesHojeFiltrados.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'historico' }]"
            @click="abaAtiva = 'historico'"
          >
            📋 Histórico
          </button>
        </div>

        <!-- Filtros -->
        <div class="filters">
          <input
            v-model="searchTerm"
            type="text"
            placeholder="Buscar visitante..."
            class="search-input"
          />
          <select v-model="filtroTipo" class="filter-select">
            <option value="">Todos os Tipos</option>
            <option value="Visitante">Visitante</option>
            <option value="Fornecedor">Fornecedor</option>
            <option value="Terceiro">Terceiro</option>
          </select>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando...</div>

      <!-- Lista -->
      <div v-else class="visitantes-grid">
        <div v-for="visitante in visitantesFiltrados" :key="visitante.id" class="visitante-card">
          <div :class="['status-indicator', getStatusClass(visitante)]"></div>

          <div class="card-header">
            <div class="avatar">
              {{ getInitials(visitante.nome) }}
            </div>
            <div class="header-info">
              <!-- 🏢 BADGE DE INSTALAÇÃO (NOVO!) -->
              <span v-if="visitante.instalacao" :class="['instalacao-badge', visitante.instalacao.toLowerCase()]">
                {{ visitante.instalacao === 'Administrativo' ? '🏢 ADM' : '🔧 MAN' }}
              </span>
              <span :class="['badge', visitante.tipo?.toLowerCase()]">
                {{ visitante.tipo }}
              </span>
              <span :class="['status-badge', getStatusClass(visitante)]">
                {{ getStatusText(visitante) }}
              </span>
            </div>
          </div>

          <div class="card-body">
            <h3>{{ visitante.nome }}</h3>
            
            <div v-if="visitante.empresa" class="info-row">
              <span class="label">🏢 Empresa:</span>
              <span>{{ visitante.empresa }}</span>
            </div>

            <div v-if="visitante.cpf" class="info-row">
              <span class="label">📄 CPF:</span>
              <span>{{ formatCPF(visitante.cpf) }}</span>
            </div>

            <div class="info-row">
              <span class="label">👤 Responsável:</span>
              <span>{{ visitante.responsavel?.nome || '-' }}</span>
            </div>

            <div v-if="visitante.agendamento && !visitante.entrada" class="info-row highlight">
              <span class="label">📅 Agendado:</span>
              <span>{{ formatDataHora(visitante.agendamento) }}</span>
            </div>

            <div v-if="visitante.entrada" class="info-row success">
              <span class="label">✅ Entrada:</span>
              <span>{{ formatDataHora(visitante.entrada) }}</span>
            </div>

            <div v-if="visitante.saida" class="info-row">
              <span class="label">🚪 Saída:</span>
              <span>{{ formatDataHora(visitante.saida) }}</span>
            </div>

            <div v-if="visitante.entrada" class="info-row tempo">
              <span class="label">⏱️ Tempo:</span>
              <span class="tempo-destaque">{{ calcularTempo(visitante.entrada, visitante.saida) }}</span>
            </div>

            <div v-if="visitante.tipo_veiculo || visitante.placa_veiculo" class="info-row">
              <span class="label">🚗 Veículo:</span>
              <span>{{ formatVeiculo(visitante) }}</span>
            </div>

            <div v-if="visitante.observacao" class="observacao">
              <strong>💬 Obs:</strong> {{ visitante.observacao }}
            </div>
          </div>

          <div class="card-actions">
            <button
              v-if="!visitante.entrada"
              @click="registrarEntrada(visitante.id)"
              class="btn-action entrada"
            >
              ⬇️ Registrar Entrada
            </button>

            <button
              v-if="visitante.entrada && !visitante.saida"
              @click="registrarSaida(visitante.id)"
              class="btn-action saida"
            >
              ⬆️ Registrar Saída
            </button>

            <div v-if="visitante.saida" class="finalizado-badge">
              ✅ Visita Finalizada
            </div>
          </div>
        </div>

        <div v-if="visitantesFiltrados.length === 0" class="empty">
          <div class="empty-icon">👥</div>
          <p>{{ getEmptyMessage() }}</p>
        </div>
      </div>

      <!-- Modal Novo Visitante -->
      <div v-if="showModalNovo" class="modal-overlay" @click.self="showModalNovo = false">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Novo Visitante</h2>
            <button @click="showModalNovo = false" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarVisitante" class="modal-form">
            <!-- 🏢 INSTALAÇÃO (NOVO!) -->
            <div class="form-group-destaque">
              <label>🏢 Portaria de Entrada *</label>
              <div class="instalacao-options">
                <label class="radio-card">
                  <input
                    type="radio"
                    v-model="formData.instalacao"
                    value="Administrativo"
                    required
                  />
                  <div class="radio-content">
                    <span class="radio-icon">🏢</span>
                    <span class="radio-text">Administrativo</span>
                  </div>
                </label>
                <label class="radio-card">
                  <input
                    type="radio"
                    v-model="formData.instalacao"
                    value="Manutenção"
                    required
                  />
                  <div class="radio-content">
                    <span class="radio-icon">🔧</span>
                    <span class="radio-text">Manutenção</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label>Tipo *</label>
              <select v-model="formData.tipo" required class="form-input">
                <option value="Visitante">Visitante</option>
                <option value="Fornecedor">Fornecedor</option>
                <option value="Terceiro">Terceiro</option>
              </select>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Nome Completo *</label>
                <input v-model="formData.nome" type="text" required class="form-input" />
              </div>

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
            </div>

            <div class="form-group">
              <label>Empresa</label>
              <input v-model="formData.empresa" type="text" class="form-input" />
            </div>

            <!-- CAMPO DE BUSCA DE RESPONSÁVEL -->
            <div class="form-group">
              <label>Responsável pela Visita</label>
              <div class="responsavel-search">
                <input
                  v-model="searchResponsavel"
                  type="text"
                  placeholder="Digite para buscar colaborador..."
                  class="form-input"
                  @input="buscarResponsaveis"
                  @focus="showDropdownResponsavel = true"
                  :disabled="!!responsavelSelecionado"
                />
                
                <!-- Dropdown de resultados -->
                <div v-if="showDropdownResponsavel && responsaveisEncontrados.length > 0" class="responsavel-dropdown">
                  <div
                    v-for="resp in responsaveisEncontrados"
                    :key="resp.id"
                    class="responsavel-item"
                    @click="selecionarResponsavel(resp)"
                  >
                    <div class="responsavel-avatar">
                      {{ getInitials(resp.nome) }}
                    </div>
                    <div class="responsavel-info">
                      <strong>{{ resp.nome }}</strong>
                      <small>{{ resp.departamento || resp.setor || 'Sem departamento' }}</small>
                    </div>
                  </div>
                </div>
                
                <div v-if="showDropdownResponsavel && searchResponsavel.length >= 2 && responsaveisEncontrados.length === 0" class="responsavel-dropdown">
                  <div class="responsavel-item-loading">❌ Nenhum colaborador encontrado</div>
                </div>
                
                <!-- Responsável selecionado -->
                <div v-if="responsavelSelecionado" class="responsavel-selecionado">
                  <div class="responsavel-selecionado-info">
                    <div class="responsavel-avatar-selected">
                      {{ getInitials(responsavelSelecionado.nome) }}
                    </div>
                    <div>
                      <div class="responsavel-nome">{{ responsavelSelecionado.nome }}</div>
                      <div class="responsavel-cargo">{{ responsavelSelecionado.departamento || 'Sem departamento' }}</div>
                    </div>
                  </div>
                  <button type="button" @click="removerResponsavel" class="btn-remove-resp">✕</button>
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Data/Hora Entrada *</label>
                <input v-model="formData.entrada" type="datetime-local" required class="form-input" />
              </div>

              <div class="form-group">
                <label>Necessita Desembarque?</label>
                <select v-model="formData.necessidade_desembarque" class="form-input">
                  <option :value="false">Não</option>
                  <option :value="true">Sim</option>
                </select>
              </div>
            </div>

            <!-- Veículo -->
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
                <label>Modelo</label>
                <input v-model="formData.modelo_veiculo" type="text" placeholder="Ex: Gol, CG 160" class="form-input" />
              </div>
            </div>

            <div class="form-group">
              <label>Observações</label>
              <textarea v-model="formData.observacao" rows="3" class="form-input"></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" @click="showModalNovo = false" class="btn-secondary">
                Cancelar
              </button>
              <button type="submit" class="btn-primary" :disabled="salvando">
                {{ salvando ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Relatório -->
      <RelatorioVisitantesModal
        v-if="showModalRelatorio"
        @close="showModalRelatorio = false"
      />
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { supabase } from '@/config/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import RelatorioVisitantesModal from '@/components/modals/RelatorioVisitantesModal.vue'
import { useToast } from 'vue-toastification'

const toast = useToast()

const visitantes = ref([])
const loading = ref(true)
const salvando = ref(false)
const searchTerm = ref('')
const filtroTipo = ref('')
const filtroInstalacao = ref('') // 🏢 NOVO!
const abaAtiva = ref('agendados')
const showModalNovo = ref(false)
const showModalRelatorio = ref(false)

// Variáveis para busca de responsável
const searchResponsavel = ref('')
const colaboradoresDisponiveis = ref([]) // ✅ NOVA: Lista completa
const responsavelSelecionado = ref(null)
const showDropdownResponsavel = ref(false)

// Variáveis para realtime e polling
let realtimeChannel = null
let pollingInterval = null

const formData = ref({
  tipo: 'Visitante',
  nome: '',
  cpf: '',
  empresa: '',
  responsavel_id: null,
  instalacao: '', // 🏢 NOVO!
  entrada: new Date().toISOString().slice(0, 16),
  necessidade_desembarque: false,
  observacao: '',
  tipo_veiculo: '',
  modelo_veiculo: '',
  placa_veiculo: ''
})

const hoje = new Date()
hoje.setHours(0, 0, 0, 0)

// 🏢 COMPUTED COM FILTRO DE INSTALAÇÃO
const visitantesFiltradosInstalacao = computed(() => {
  let result = visitantes.value
  
  if (filtroInstalacao.value) {
    result = result.filter(v => v.instalacao === filtroInstalacao.value)
  }
  
  return result
})

const visitantesPresentes = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => v.entrada && !v.saida).length
})

const visitantesAgendados = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => {
    if (!v.agendamento || v.entrada) return false
    const agendamento = new Date(v.agendamento)
    agendamento.setHours(0, 0, 0, 0)
    return agendamento.getTime() === hoje.getTime()
  }).length
})

const totalHoje = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => {
    if (!v.entrada) return false
    const entrada = new Date(v.entrada)
    entrada.setHours(0, 0, 0, 0)
    return entrada.getTime() === hoje.getTime()
  }).length
})

const visitantesAgendadosFiltrados = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => v.agendamento && !v.entrada)
})

const visitantesPresentesFiltrados = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => v.entrada && !v.saida)
})

const visitantesHojeFiltrados = computed(() => {
  return visitantesFiltradosInstalacao.value.filter(v => {
    if (!v.entrada) return false
    const entrada = new Date(v.entrada)
    entrada.setHours(0, 0, 0, 0)
    return entrada.getTime() === hoje.getTime()
  })
})

const visitantesFiltrados = computed(() => {
  let result = []

  if (abaAtiva.value === 'agendados') {
    result = visitantesAgendadosFiltrados.value
  } else if (abaAtiva.value === 'presentes') {
    result = visitantesPresentesFiltrados.value
  } else if (abaAtiva.value === 'hoje') {
    result = visitantesHojeFiltrados.value
  } else {
    result = [...visitantesFiltradosInstalacao.value]
  }

  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.nome?.toLowerCase().includes(term) ||
      v.empresa?.toLowerCase().includes(term) ||
      v.cpf?.includes(term)
    )
  }

  if (filtroTipo.value) {
    result = result.filter(v => v.tipo === filtroTipo.value)
  }

  return result.sort((a, b) => {
    const dateA = new Date(a.agendamento || a.entrada || a.criado_em)
    const dateB = new Date(b.agendamento || b.entrada || b.criado_em)
    return dateB - dateA
  })
})

const getStatusClass = (visitante) => {
  if (visitante.saida) return 'finalizado'
  if (visitante.entrada) return 'presente'
  return 'agendado'
}

const getStatusText = (visitante) => {
  if (visitante.saida) return '✅ Finalizado'
  if (visitante.entrada) return '🟢 Presente'
  return '📅 Agendado'
}

const getEmptyMessage = () => {
  if (filtroInstalacao.value) {
    return `Nenhum visitante para ${filtroInstalacao.value}`
  }
  if (abaAtiva.value === 'agendados') return 'Nenhum visitante agendado'
  if (abaAtiva.value === 'presentes') return 'Nenhum visitante presente'
  if (abaAtiva.value === 'hoje') return 'Nenhuma visita hoje'
  return 'Nenhum visitante registrado'
}

const formatVeiculo = (visitante) => {
  const partes = []
  if (visitante.tipo_veiculo) partes.push(visitante.tipo_veiculo)
  if (visitante.modelo_veiculo) partes.push(visitante.modelo_veiculo)
  if (visitante.placa_veiculo) partes.push(`(${visitante.placa_veiculo})`)
  return partes.join(' ') || '-'
}

const getInitials = (nome) => {
  if (!nome) return '?'
  const parts = nome.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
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

const formatDataHora = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatCPF = (cpf) => {
  if (!cpf) return ''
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

const calcularTempo = (entradaStr, saidaStr) => {
  if (!entradaStr) return '-'
  const entrada = new Date(entradaStr)
  const saida = saidaStr ? new Date(saidaStr) : new Date()
  const diffMs = saida - entrada
  const diffMin = Math.floor(diffMs / 60000)
  const horas = Math.floor(diffMin / 60)
  const minutos = diffMin % 60
  return horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`
}

// ✅ FILTRO LOCAL (igual à tela de Portaria que funciona)
const responsaveisEncontrados = computed(() => {
  if (!searchResponsavel.value || searchResponsavel.value.length < 2) {
    return []
  }
  
  const query = searchResponsavel.value.toLowerCase()
  
  return colaboradoresDisponiveis.value
    .filter(c =>
      c.nome?.toLowerCase().includes(query) ||
      c.matricula?.toLowerCase().includes(query)
    )
    .slice(0, 10)
})

// ✅ BUSCAR RESPONSÁVEIS (apenas mostra dropdown)
const buscarResponsaveis = () => {
  if (searchResponsavel.value.length >= 2) {
    showDropdownResponsavel.value = true
  } else {
    showDropdownResponsavel.value = false
  }
}

const selecionarResponsavel = (resp) => {
  responsavelSelecionado.value = resp
  formData.value.responsavel_id = resp.id
  searchResponsavel.value = ''
  showDropdownResponsavel.value = false
  
  console.log('✅ Responsável selecionado:', resp.nome)
}

const removerResponsavel = () => {
  responsavelSelecionado.value = null
  formData.value.responsavel_id = null
  searchResponsavel.value = ''
  
  console.log('🗑️ Responsável removido')
}

const loadVisitantes = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('visitantes')
      .select('*, responsavel:colaboradores(nome)')
      .order('criado_em', { ascending: false })

    if (error) throw error
    visitantes.value = data || []
  } catch (error) {
    console.error('Erro ao carregar visitantes:', error)
    toast.error('Erro ao carregar visitantes')
  } finally {
    loading.value = false
  }
}

// ✅ CARREGAR COLABORADORES (igual à tela de Portaria)
const fetchColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .eq('filial', 'MATRIZ')
      .eq('situacao', 'ATIVO')
      .order('nome')

    if (error) throw error
    colaboradoresDisponiveis.value = data || []
    console.log('✅ Colaboradores carregados:', data?.length)
  } catch (error) {
    console.error('❌ Erro ao carregar colaboradores:', error)
    toast.error('Erro ao carregar colaboradores')
  }
}

const registrarEntrada = async (id) => {
  if (!confirm('Confirmar ENTRADA do visitante?')) return

  try {
    const localTimestamp = getLocalTimestamp()
    
    const { error } = await supabase
      .from('visitantes')
      .update({ entrada: localTimestamp })
      .eq('id', id)

    if (error) throw error

    toast.success('✅ Entrada registrada com sucesso!')
    await loadVisitantes()
  } catch (error) {
    console.error('Erro ao registrar entrada:', error)
    toast.error('Erro ao registrar entrada')
  }
}

const registrarSaida = async (id) => {
  if (!confirm('Confirmar SAÍDA do visitante?')) return

  try {
    const localTimestamp = getLocalTimestamp()
    
    const { error } = await supabase
      .from('visitantes')
      .update({ saida: localTimestamp })
      .eq('id', id)

    if (error) throw error

    toast.success('✅ Saída registrada com sucesso!')
    await loadVisitantes()
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
    toast.error('Erro ao registrar saída')
  }
}

const salvarVisitante = async () => {
  // ✅ Validar instalação
  if (!formData.value.instalacao) {
    toast.warning('Selecione a portaria de entrada!')
    return
  }

  salvando.value = true

  try {
    const dateTimeLocal = formData.value.entrada
    const [datePart, timePart] = dateTimeLocal.split('T')
    const timestampPostgres = `${datePart} ${timePart}:00`
    
    const { error } = await supabase
      .from('visitantes')
      .insert([{
        tipo: formData.value.tipo,
        nome: formData.value.nome,
        cpf: formData.value.cpf,
        empresa: formData.value.empresa,
        responsavel_id: formData.value.responsavel_id,
        instalacao: formData.value.instalacao, // 🏢 NOVO!
        entrada: timestampPostgres,
        necessidade_desembarque: formData.value.necessidade_desembarque,
        observacao: formData.value.observacao,
        tipo_veiculo: formData.value.tipo_veiculo,
        modelo_veiculo: formData.value.modelo_veiculo,
        placa_veiculo: formData.value.placa_veiculo,
        criado_por: 'Portaria'
      }])

    if (error) throw error

    toast.success(`✅ Visitante registrado para ${formData.value.instalacao}!`)
    showModalNovo.value = false
    resetForm()
    await loadVisitantes()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    toast.error('Erro ao salvar visitante: ' + error.message)
  } finally {
    salvando.value = false
  }
}

const resetForm = () => {
  formData.value = {
    tipo: 'Visitante',
    nome: '',
    cpf: '',
    empresa: '',
    responsavel_id: null,
    instalacao: '',
    entrada: new Date().toISOString().slice(0, 16),
    necessidade_desembarque: false,
    observacao: '',
    tipo_veiculo: '',
    modelo_veiculo: '',
    placa_veiculo: ''
  }
  responsavelSelecionado.value = null
  searchResponsavel.value = ''
}

const startPolling = () => {
  console.log('🔄 Iniciando polling (atualização a cada 10s)...')
  
  pollingInterval = setInterval(() => {
    console.log('🔄 Recarregando visitantes (polling)...')
    loadVisitantes()
  }, 10000)
}

const stopPolling = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
    console.log('🛑 Polling desativado')
  }
}

const setupRealtime = () => {
  console.log('🔌 Conectando ao Realtime (Portaria - Visitantes)...')
  
  realtimeChannel = supabase
    .channel('portaria-visitantes-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'visitantes'
      },
      (payload) => {
        console.log('🔔 REALTIME FUNCIONOU! (Portaria)', payload)
        
        stopPolling()
        
        loadVisitantes()
        
        if (payload.eventType === 'INSERT') {
          const visitante = payload.new
          toast.success(`📅 Novo visitante agendado: ${visitante.nome}`)
        } else if (payload.eventType === 'UPDATE') {
          const visitante = payload.new
          const old = payload.old
          
          if (visitante.entrada && !old.entrada) {
            toast.info(`⬇️ Visitante chegou: ${visitante.nome}`)
          } else if (visitante.saida && !old.saida) {
            toast.info(`⬆️ Visitante saiu: ${visitante.nome}`)
          } else {
            toast.info(`✏️ Visitante atualizado: ${visitante.nome}`)
          }
        } else if (payload.eventType === 'DELETE') {
          toast.warning('🗑️ Visitante removido')
        }
      }
    )
    .subscribe((status) => {
      console.log('📡 Status Realtime (Portaria):', status)
      
      if (status === 'SUBSCRIBED') {
        console.log('✅ Realtime conectado (Portaria - Visitantes)')
        toast.success('🔔 Atualizações em tempo real ativadas!')
        stopPolling()
      } else if (status === 'CHANNEL_ERROR') {
        console.error('❌ Erro ao conectar Realtime')
        toast.error('Erro na conexão em tempo real. Usando atualização automática.')
        startPolling()
      }
    })
}

// Fechar dropdown ao clicar fora
const handleClickOutside = (event) => {
  if (!event.target.closest('.responsavel-search')) {
    showDropdownResponsavel.value = false
  }
}

onMounted(() => {
  loadVisitantes()
  fetchColaboradores() // ✅ CARREGAR COLABORADORES NO INÍCIO
  setupRealtime()
  
  setTimeout(() => {
    if (!realtimeChannel || realtimeChannel.state !== 'joined') {
      console.warn('⚠️ Realtime não conectou. Usando Polling...')
      toast.warning('📡 Modo atualização automática ativado (10s)')
      startPolling()
    }
  }, 5000)
  
  if (typeof window !== 'undefined') {
    window.addEventListener('click', handleClickOutside)
  }
})

onUnmounted(() => {
  if (realtimeChannel) {
    console.log('🔌 Desconectando Realtime (Portaria - Visitantes)')
    supabase.removeChannel(realtimeChannel)
    realtimeChannel = null
  }
  stopPolling()
  
  if (typeof window !== 'undefined') {
    window.removeEventListener('click', handleClickOutside)
  }
})
</script>

<style scoped>
.visitantes-view {
  max-width: 1600px;
  margin: 0 auto;
  padding: 24px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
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
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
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
  box-shadow: 0 8px 20px rgba(243, 156, 18, 0.4);
}

/* 🏢 FILTRO DE INSTALAÇÃO (NOVO!) */
.filtro-instalacao {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  background: white;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.filtro-btn {
  flex: 1;
  padding: 16px;
  background: #ecf0f1;
  border: 3px solid #ecf0f1;
  border-radius: 12px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.filtro-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.filtro-btn.active {
  border-color: #667eea;
  background: #667eea;
  color: white;
}

.filtro-btn.administrativo.active {
  border-color: #3498db;
  background: #3498db;
}

.filtro-btn.manutencao.active {
  border-color: #f39c12;
  background: #f39c12;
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
  transition: transform 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.stat-card.presentes {
  border-left: 4px solid #2ecc71;
}

.stat-card.agendados {
  border-left: 4px solid #3498db;
}

.stat-card.hoje {
  border-left: 4px solid #f39c12;
}

.stat-icon {
  font-size: 48px;
}

.stat-content h3 {
  font-size: 36px;
  margin: 0 0 4px 0;
  color: #2c3e50;
  font-weight: 700;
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
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 250px;
}

.search-input:focus {
  outline: none;
  border-color: #f39c12;
}

.filter-select {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 180px;
}

.filter-select:focus {
  outline: none;
  border-color: #f39c12;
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
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 24px;
}

.visitante-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  position: relative;
}

.visitante-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.status-indicator {
  position: absolute;
  top: 0;
  left: 0;
  width: 6px;
  height: 100%;
}

.status-indicator.agendado {
  background: #3498db;
}

.status-indicator.presente {
  background: #2ecc71;
  animation: pulse 2s infinite;
}

.status-indicator.finalizado {
  background: #95a5a6;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.card-header {
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: white;
  color: #f39c12;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 600;
  border: 3px solid rgba(255,255,255,0.3);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

/* 🏢 BADGE DE INSTALAÇÃO (NOVO!) */
.instalacao-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.instalacao-badge.administrativo {
  background: #3498db;
}

.instalacao-badge.manutenção {
  background: #e67e22;
}

.badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.badge.visitante { background: #3498db; }
.badge.fornecedor { background: #9b59b6; }
.badge.terceiro { background: #e74c3c; }

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.status-badge.agendado {
  background: rgba(255, 255, 255, 0.3);
  color: white;
}

.status-badge.presente {
  background: rgba(46, 204, 113, 0.9);
  color: white;
}

.status-badge.finalizado {
  background: rgba(149, 165, 166, 0.9);
  color: white;
}

.card-body {
  padding: 20px;
}

.card-body h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 16px 0;
  font-weight: 600;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
  align-items: center;
}

.info-row:last-of-type {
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

.info-row.tempo {
  background: #e3f2fd;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-bottom: none;
}

.label {
  color: #7f8c8d;
  font-weight: 500;
}

.tempo-destaque {
  font-weight: 700;
  color: #1976d2;
  font-size: 16px;
}

.observacao {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  font-size: 14px;
  color: #2c3e50;
  border-left: 4px solid #f39c12;
}

.card-actions {
  padding: 16px;
  border-top: 1px solid #ecf0f1;
  display: flex;
  gap: 12px;
}

.btn-action {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-action.entrada {
  background: #2ecc71;
  color: white;
}

.btn-action.entrada:hover {
  background: #27ae60;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(46, 204, 113, 0.3);
}

.btn-action.saida {
  background: #e74c3c;
  color: white;
}

.btn-action.saida:hover {
  background: #c0392b;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(231, 76, 60, 0.3);
}

.finalizado-badge {
  flex: 1;
  text-align: center;
  padding: 12px;
  background: #d4edda;
  color: #155724;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
}

.btn-primary {
  padding: 12px 24px;
  background: #f39c12;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.btn-primary:hover:not(:disabled) {
  background: #e67e22;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(243, 156, 18, 0.3);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  padding: 12px 24px;
  background: #ecf0f1;
  color: #2c3e50;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background: #d5dbdb;
}

.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
  grid-column: 1 / -1;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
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
  backdrop-filter: blur(4px);
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 32px;
  width: 100%;
  max-width: 700px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 32px;
  cursor: pointer;
  color: #7f8c8d;
  transition: color 0.2s;
  line-height: 1;
}

.close-btn:hover {
  color: #2c3e50;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 🏢 FORM INSTALAÇÃO (NOVO!) */
.form-group-destaque {
  margin-bottom: 8px;
  padding: 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.form-group-destaque label {
  display: block;
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 16px;
  color: white;
}

.instalacao-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.radio-card {
  cursor: pointer;
}

.radio-card input[type="radio"] {
  display: none;
}

.radio-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  border: 3px solid white;
  transition: all 0.3s;
}

.radio-card input[type="radio"]:checked + .radio-content {
  border-color: #27ae60;
  background: #d4edda;
  transform: scale(1.05);
}

.radio-icon {
  font-size: 48px;
}

.radio-text {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
}

.form-section {
  margin-top: 8px;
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
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.form-input {
  padding: 12px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s;
  font-family: inherit;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #f39c12;
}

.form-input:disabled {
  background: #f8f9fa;
  cursor: not-allowed;
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

/* ESTILOS DO CAMPO DE BUSCA DE RESPONSÁVEL */
.responsavel-search {
  position: relative;
}

.responsavel-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 2px solid #ecf0f1;
  border-top: none;
  border-radius: 0 0 8px 8px;
  max-height: 250px;
  overflow-y: auto;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  margin-top: -2px;
}

.responsavel-item {
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid #ecf0f1;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: background-color 0.2s;
}

.responsavel-item:hover {
  background: #f8f9fa;
}

.responsavel-item:last-child {
  border-bottom: none;
}

.responsavel-item-loading {
  padding: 12px;
  text-align: center;
  color: #7f8c8d;
}

.responsavel-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
}

.responsavel-info {
  flex: 1;
}

.responsavel-info strong {
  display: block;
  color: #2c3e50;
  font-size: 14px;
}

.responsavel-info small {
  color: #7f8c8d;
  font-size: 12px;
}

.responsavel-selecionado {
  margin-top: 12px;
  padding: 12px;
  background: #f0f7ff;
  border: 2px solid #667eea;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.responsavel-selecionado-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.responsavel-avatar-selected {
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
}

.responsavel-nome {
  font-weight: 600;
  color: #2c3e50;
  font-size: 14px;
}

.responsavel-cargo {
  font-size: 12px;
  color: #7f8c8d;
}

.btn-remove-resp {
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-remove-resp:hover {
  background: #c0392b;
  transform: scale(1.1);
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
  padding-top: 24px;
  border-top: 1px solid #ecf0f1;
}

@media (max-width: 768px) {
  .visitantes-view {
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

  .filtro-instalacao {
    flex-direction: column;
  }

  .stats {
    grid-template-columns: 1fr;
  }

  .tabs {
    flex-direction: column;
  }

  .filters {
    flex-direction: column;
  }

  .search-input,
  .filter-select {
    width: 100%;
    min-width: auto;
  }

  .visitantes-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .instalacao-options {
    grid-template-columns: 1fr;
  }

  .card-actions {
    flex-direction: column;
  }
}
</style>