=<template>
  <AppLayout>
    <div class="relatorio-view">
      <div class="header">
        <h1>📋 Relatórios Operacionais</h1>
        <button @click="showModalNovoRelatorio = true" class="btn-primary">
          ✏️ Novo Relatório
        </button>
      </div>

      <!-- Filtros -->
      <div class="controls">
        <div class="filters">
          <select v-model="filterStatus" class="filter-select">
            <option value="">Todos os status</option>
            <option value="em_andamento">Em Andamento</option>
            <option value="finalizado">Finalizado</option>
          </select>

          <select v-model="filterInstalacao" class="filter-select">
            <option value="">Todas as instalações</option>
            <option value="Administrativo">Administrativo</option>
            <option value="Manutenção">Manutenção</option>
          </select>

          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar..."
            class="search-input"
          />
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando relatórios...</div>

      <!-- Lista de Relatórios -->
      <div v-else class="relatorios-grid">
        <div
          v-for="relatorio in relatoriosFiltrados"
          :key="relatorio.id"
          class="relatorio-card"
        >
          <div class="relatorio-header">
            <span :class="['status-badge', relatorio.status]">
              {{ relatorio.status === 'finalizado' ? '✅ Finalizado' : '⏳ Em Andamento' }}
            </span>
            <span class="instalacao-badge">{{ relatorio.instalacao }}</span>
          </div>

          <div class="relatorio-body">
            <div class="info-row">
              <strong>📅 Início:</strong>
              <span>{{ formatDateTime(relatorio.inicio_plantao) }}</span>
            </div>

            <div v-if="relatorio.fim_plantao" class="info-row">
              <strong>🏁 Fim:</strong>
              <span>{{ formatDateTime(relatorio.fim_plantao) }}</span>
            </div>

            <div class="info-row">
              <strong>👤 Porteiro:</strong>
              <span>{{ getPorteiroNome(relatorio.porteiro_atual_id) }}</span>
            </div>

            <div v-if="relatorio.porteiro_anterior_id" class="info-row">
              <strong>🔄 Recebeu de:</strong>
              <span>{{ getPorteiroNome(relatorio.porteiro_anterior_id) }}</span>
            </div>

            <div v-if="relatorio.porteiro_proximo_id" class="info-row">
              <strong>👉 Passou para:</strong>
              <span>{{ getPorteiroNome(relatorio.porteiro_proximo_id) }}</span>
            </div>
          </div>

          <div class="relatorio-actions">
            <button @click="verDetalhes(relatorio)" class="btn-view">
              👁️ Ver Detalhes
            </button>
            <button
              v-if="relatorio.status === 'em_andamento'"
              @click="editarRelatorio(relatorio)"
              class="btn-edit"
            >
              ✏️ Editar
            </button>
            <button @click="gerarPDF(relatorio)" class="btn-pdf">
              📄 Gerar PDF
            </button>
          </div>
        </div>

        <div v-if="relatoriosFiltrados.length === 0" class="empty-state">
          <p>Nenhum relatório encontrado</p>
        </div>
      </div>

      <!-- Modal Novo/Editar Relatório -->
      <div v-if="showModalNovoRelatorio" class="modal-overlay" @click="closeModal">
        <div class="modal-content modal-large" @click.stop>
          <div class="modal-header">
            <h2>{{ relatorioEdit ? '✏️ Editar Relatório' : '📋 Novo Relatório Operacional' }}</h2>
            <button @click="closeModal" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarRelatorio" class="modal-form">
            <!-- Início do Plantão -->
            <div class="form-row">
              <div class="form-group">
                <label>📅 Data de Início *</label>
                <input
                  v-model="formData.inicio_data"
                  type="date"
                  required
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>🕐 Hora de Início *</label>
                <input
                  v-model="formData.inicio_hora"
                  type="time"
                  required
                  class="form-input"
                />
              </div>
            </div>

            <!-- Instalação -->
            <div class="form-group">
              <label>🏢 Instalação *</label>
              <select v-model="formData.instalacao" required class="form-input">
                <option value="">Selecione</option>
                <option value="Administrativo">Administrativo</option>
                <option value="Manutenção">Manutenção</option>
              </select>
            </div>

            <!-- Recebeu Plantão de -->
            <div class="form-group">
              <label>🔄 Recebeu Plantão de (Opcional)</label>
              <select v-model="formData.porteiro_anterior_id" class="form-input">
                <option value="">Nenhum (primeiro plantão do dia)</option>
                <option
                  v-for="porteiro in porteiros"
                  :key="porteiro.id"
                  :value="porteiro.id"
                >
                  {{ porteiro.colaborador?.nome || 'Porteiro' }}
                </option>
              </select>
            </div>

            <!-- Ocorrências -->
            <div class="form-group">
              <label>📝 Ocorrências</label>
              <textarea
                v-model="formData.ocorrencias"
                rows="6"
                placeholder="Descreva as ocorrências durante o plantão..."
                class="form-input"
              ></textarea>
            </div>

            <!-- Passagem de Plantão -->
            <div class="form-group">
              <label>💬 Passagem de Plantão</label>
              <textarea
                v-model="formData.passagem_plantao"
                rows="4"
                placeholder="Informações importantes para o próximo plantão..."
                class="form-input"
              ></textarea>
            </div>

            <!-- Fim do Plantão (Opcional) -->
            <div class="form-row">
              <div class="form-group">
                <label>📅 Data de Fim (Opcional)</label>
                <input
                  v-model="formData.fim_data"
                  type="date"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>🕐 Hora de Fim (Opcional)</label>
                <input
                  v-model="formData.fim_hora"
                  type="time"
                  class="form-input"
                />
              </div>
            </div>

            <!-- Próximo Porteiro (opcional) -->
            <div class="form-group" v-if="formData.fim_data && formData.fim_hora">
              <label>👉 Passará Plantão para (Opcional)</label>
              <select v-model="formData.porteiro_proximo_id" class="form-input">
                <option value="">Nenhum</option>
                <option
                  v-for="porteiro in porteiros"
                  :key="porteiro.id"
                  :value="porteiro.id"
                >
                  {{ porteiro.colaborador?.nome || 'Porteiro' }}
                </option>
              </select>
              <small>Selecione o próximo porteiro para solicitar sua assinatura</small>
            </div>

            <!-- ✍️ ASSINATURA DO PORTEIRO ATUAL (OBRIGATÓRIA) -->
            <div class="form-group">
              <label class="assinatura-label">
                ✍️ Assinatura do Porteiro Atual *
              </label>
              <div class="assinatura-info">
                <small>{{ getPorteiroNome(authStore.user?.id) || 'Você' }} - Porteiro responsável pelo plantão</small>
              </div>
              <div class="assinatura-container">
                <canvas
                  ref="canvasAssinaturaAtual"
                  class="canvas-assinatura"
                  @mousedown="(e) => startDrawing(e, 'atual')"
                  @mousemove="(e) => draw(e, 'atual')"
                  @mouseup="stopDrawing"
                  @mouseleave="stopDrawing"
                  @touchstart="(e) => startDrawingTouch(e, 'atual')"
                  @touchmove="(e) => drawTouch(e, 'atual')"
                  @touchend="stopDrawing"
                ></canvas>
                <button
                  type="button"
                  @click="limparAssinatura('atual')"
                  class="btn-limpar-assinatura"
                >
                  🗑️ Limpar
                </button>
              </div>
              <small class="help-text">Assine dentro da caixa acima</small>
            </div>

            <!-- ✍️ ASSINATURA DO PRÓXIMO PORTEIRO (CONDICIONAL) -->
            <div class="form-group" v-if="formData.porteiro_proximo_id">
              <label class="assinatura-label">
                ✍️ Assinatura do Próximo Porteiro *
              </label>
              <div class="assinatura-info">
                <small>{{ getPorteiroNome(formData.porteiro_proximo_id) }} - Está recebendo o plantão</small>
              </div>
              <div class="assinatura-container">
                <canvas
                  ref="canvasAssinaturaProximo"
                  class="canvas-assinatura canvas-proximo"
                  @mousedown="(e) => startDrawing(e, 'proximo')"
                  @mousemove="(e) => draw(e, 'proximo')"
                  @mouseup="stopDrawing"
                  @mouseleave="stopDrawing"
                  @touchstart="(e) => startDrawingTouch(e, 'proximo')"
                  @touchmove="(e) => drawTouch(e, 'proximo')"
                  @touchend="stopDrawing"
                ></canvas>
                <button
                  type="button"
                  @click="limparAssinatura('proximo')"
                  class="btn-limpar-assinatura"
                >
                  🗑️ Limpar
                </button>
              </div>
              <small class="help-text">O próximo porteiro deve assinar aqui para confirmar o recebimento</small>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModal" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : (relatorioEdit ? 'Atualizar' : 'Salvar Relatório') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Detalhes -->
      <div v-if="showModalDetalhes" class="modal-overlay" @click="showModalDetalhes = false">
        <div class="modal-content modal-detalhes" @click.stop>
          <div class="modal-header">
            <h2>📋 Detalhes do Relatório</h2>
            <button @click="showModalDetalhes = false" class="btn-close">×</button>
          </div>

          <div class="detalhes-content">
            <div class="detalhe-section">
              <h3>📅 Informações do Plantão</h3>
              <div class="detalhe-row">
                <span class="label">Início:</span>
                <span class="value">{{ formatDateTime(relatorioDetalhes?.inicio_plantao) }}</span>
              </div>
              <div class="detalhe-row">
                <span class="label">Fim:</span>
                <span class="value">
                  {{ relatorioDetalhes?.fim_plantao ? formatDateTime(relatorioDetalhes.fim_plantao) : 'Em andamento' }}
                </span>
              </div>
              <div class="detalhe-row">
                <span class="label">Instalação:</span>
                <span class="value">{{ relatorioDetalhes?.instalacao }}</span>
              </div>
              <div class="detalhe-row">
                <span class="label">Status:</span>
                <span :class="['status-badge', relatorioDetalhes?.status]">
                  {{ relatorioDetalhes?.status === 'finalizado' ? 'Finalizado' : 'Em Andamento' }}
                </span>
              </div>
            </div>

            <div class="detalhe-section">
              <h3>👤 Porteiros</h3>
              <div class="detalhe-row">
                <span class="label">Porteiro Atual:</span>
                <span class="value">{{ getPorteiroNome(relatorioDetalhes?.porteiro_atual_id) }}</span>
              </div>
              <div v-if="relatorioDetalhes?.porteiro_anterior_id" class="detalhe-row">
                <span class="label">Recebeu de:</span>
                <span class="value">{{ getPorteiroNome(relatorioDetalhes?.porteiro_anterior_id) }}</span>
              </div>
              <div v-if="relatorioDetalhes?.porteiro_proximo_id" class="detalhe-row">
                <span class="label">Passou para:</span>
                <span class="value">{{ getPorteiroNome(relatorioDetalhes?.porteiro_proximo_id) }}</span>
              </div>
            </div>

            <div v-if="relatorioDetalhes?.ocorrencias" class="detalhe-section">
              <h3>📝 Ocorrências</h3>
              <p class="texto-completo">{{ relatorioDetalhes.ocorrencias }}</p>
            </div>

            <div v-if="relatorioDetalhes?.passagem_plantao" class="detalhe-section">
              <h3>💬 Passagem de Plantão</h3>
              <p class="texto-completo">{{ relatorioDetalhes.passagem_plantao }}</p>
            </div>

            <!-- Assinaturas -->
            <div class="detalhe-section">
              <h3>✍️ Assinaturas</h3>
              
              <!-- Assinatura Porteiro Atual -->
              <div v-if="relatorioDetalhes?.assinatura_base64" class="assinatura-item">
                <p class="assinatura-titulo">Porteiro Atual: {{ getPorteiroNome(relatorioDetalhes?.porteiro_atual_id) }}</p>
                <img
                  :src="relatorioDetalhes.assinatura_base64"
                  alt="Assinatura Porteiro Atual"
                  class="assinatura-preview"
                />
              </div>

              <!-- Assinatura Próximo Porteiro -->
              <div v-if="relatorioDetalhes?.assinatura_proximo_base64" class="assinatura-item">
                <p class="assinatura-titulo">Próximo Porteiro: {{ getPorteiroNome(relatorioDetalhes?.porteiro_proximo_id) }}</p>
                <img
                  :src="relatorioDetalhes.assinatura_proximo_base64"
                  alt="Assinatura Próximo Porteiro"
                  class="assinatura-preview"
                />
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button @click="gerarPDF(relatorioDetalhes)" class="btn-pdf">
              📄 Gerar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'
import { useAuthStore } from '@/stores/auth'
import jsPDF from 'jspdf'

const authStore = useAuthStore()

const relatorios = ref([])
const porteiros = ref([])
const loading = ref(false)
const saving = ref(false)
const showModalNovoRelatorio = ref(false)
const showModalDetalhes = ref(false)
const relatorioDetalhes = ref(null)
const relatorioEdit = ref(null)

const filterStatus = ref('')
const filterInstalacao = ref('')
const searchQuery = ref('')

// Refs para os dois canvas de assinatura
const canvasAssinaturaAtual = ref(null)
const canvasAssinaturaProximo = ref(null)

let isDrawing = false
let ctxAtual = null
let ctxProximo = null

const formData = ref({
  inicio_data: '',
  inicio_hora: '',
  fim_data: '',
  fim_hora: '',
  instalacao: '',
  porteiro_anterior_id: '',
  porteiro_proximo_id: '',
  ocorrencias: '',
  passagem_plantao: '',
  assinatura_base64: '',
  assinatura_proximo_base64: ''
})

const relatoriosFiltrados = computed(() => {
  let filtered = relatorios.value

  if (filterStatus.value) {
    filtered = filtered.filter(r => r.status === filterStatus.value)
  }

  if (filterInstalacao.value) {
    filtered = filtered.filter(r => r.instalacao === filterInstalacao.value)
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(r =>
      r.ocorrencias?.toLowerCase().includes(query) ||
      r.passagem_plantao?.toLowerCase().includes(query)
    )
  }

  return filtered
})

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

const getPorteiroNome = (perfilId) => {
  if (!perfilId) return 'Desconhecido'
  const porteiro = porteiros.value.find(p => p.id === perfilId)
  return porteiro?.colaborador?.nome || 'Desconhecido'
}

// 🎨 FUNÇÕES DE ASSINATURA DIGITAL - ATUALIZADAS PARA DOIS CANVAS

const initCanvas = () => {
  nextTick(() => {
    // Inicializar canvas do porteiro atual
    if (canvasAssinaturaAtual.value) {
      const canvasAtual = canvasAssinaturaAtual.value
      ctxAtual = canvasAtual.getContext('2d')
      canvasAtual.width = canvasAtual.offsetWidth
      canvasAtual.height = 200
      ctxAtual.lineWidth = 2
      ctxAtual.lineCap = 'round'
      ctxAtual.strokeStyle = '#000'
      ctxAtual.fillStyle = '#fff'
      ctxAtual.fillRect(0, 0, canvasAtual.width, canvasAtual.height)
    }

    // Inicializar canvas do próximo porteiro (se existir)
    if (canvasAssinaturaProximo.value) {
      const canvasProximo = canvasAssinaturaProximo.value
      ctxProximo = canvasProximo.getContext('2d')
      canvasProximo.width = canvasProximo.offsetWidth
      canvasProximo.height = 200
      ctxProximo.lineWidth = 2
      ctxProximo.lineCap = 'round'
      ctxProximo.strokeStyle = '#000'
      ctxProximo.fillStyle = '#fff'
      ctxProximo.fillRect(0, 0, canvasProximo.width, canvasProximo.height)
    }
  })
}

const startDrawing = (e, tipo) => {
  isDrawing = true
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  const ctx = tipo === 'atual' ? ctxAtual : ctxProximo
  
  if (!canvas || !ctx) return
  
  const rect = canvas.getBoundingClientRect()
  ctx.beginPath()
  ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
}

const draw = (e, tipo) => {
  if (!isDrawing) return
  
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  const ctx = tipo === 'atual' ? ctxAtual : ctxProximo
  
  if (!canvas || !ctx) return
  
  const rect = canvas.getBoundingClientRect()
  ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
  ctx.stroke()
}

const stopDrawing = () => {
  isDrawing = false
}

const startDrawingTouch = (e, tipo) => {
  e.preventDefault()
  isDrawing = true
  
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  const ctx = tipo === 'atual' ? ctxAtual : ctxProximo
  
  if (!canvas || !ctx) return
  
  const rect = canvas.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.beginPath()
  ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top)
}

const drawTouch = (e, tipo) => {
  if (!isDrawing) return
  e.preventDefault()
  
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  const ctx = tipo === 'atual' ? ctxAtual : ctxProximo
  
  if (!canvas || !ctx) return
  
  const rect = canvas.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top)
  ctx.stroke()
}

const limparAssinatura = (tipo) => {
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  const ctx = tipo === 'atual' ? ctxAtual : ctxProximo
  
  if (!canvas || !ctx) return
  
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}

const getAssinaturaBase64 = (tipo) => {
  const canvas = tipo === 'atual' ? canvasAssinaturaAtual.value : canvasAssinaturaProximo.value
  if (!canvas) return ''
  return canvas.toDataURL('image/png')
}

// 📋 CRUD
const fetchRelatorios = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('relatorios_portaria')
      .select('*')
      .order('inicio_plantao', { ascending: false })

    if (error) throw error
    relatorios.value = data || []
  } catch (error) {
    console.error('Erro ao carregar relatórios:', error)
    alert('Erro ao carregar relatórios')
  } finally {
    loading.value = false
  }
}

const fetchPorteiros = async () => {
  try {
    const { data, error } = await supabase
      .from('perfis')
      .select('id, user_id, colaborador:colaboradores(nome)')
      .eq('tipo', 'porteiro')

    if (error) throw error
    porteiros.value = data || []
  } catch (error) {
    console.error('Erro ao carregar porteiros:', error)
  }
}

const salvarRelatorio = async () => {
  // ✅ Validar assinatura do porteiro atual (OBRIGATÓRIA)
  const assinaturaAtual = getAssinaturaBase64('atual')
  if (!assinaturaAtual) {
    alert('Por favor, assine o relatório como porteiro atual!')
    return
  }

  // ✅ Validar assinatura do próximo porteiro (SE FOI SELECIONADO)
  let assinaturaProximo = null
  if (formData.value.porteiro_proximo_id) {
    assinaturaProximo = getAssinaturaBase64('proximo')
    if (!assinaturaProximo) {
      alert('Por favor, solicite a assinatura do próximo porteiro!')
      return
    }
  }

  saving.value = true

  try {
    // Montar datas
    const inicioPlantao = new Date(`${formData.value.inicio_data}T${formData.value.inicio_hora}`)
    let fimPlantao = null

    if (formData.value.fim_data && formData.value.fim_hora) {
      fimPlantao = new Date(`${formData.value.fim_data}T${formData.value.fim_hora}`)
    }

    // Pegar perfil do usuário logado
    const { data: perfilData } = await supabase
      .from('perfis')
      .select('id')
      .eq('user_id', authStore.user.id)
      .single()

    const dados = {
      inicio_plantao: inicioPlantao.toISOString(),
      fim_plantao: fimPlantao ? fimPlantao.toISOString() : null,
      instalacao: formData.value.instalacao,
      porteiro_atual_id: perfilData.id,
      porteiro_anterior_id: formData.value.porteiro_anterior_id || null,
      porteiro_proximo_id: formData.value.porteiro_proximo_id || null,
      ocorrencias: formData.value.ocorrencias || null,
      passagem_plantao: formData.value.passagem_plantao || null,
      assinatura_base64: assinaturaAtual,
      assinatura_proximo_base64: assinaturaProximo,
      status: fimPlantao ? 'finalizado' : 'em_andamento',
      criado_por: authStore.userName
    }

    if (relatorioEdit.value) {
      // Atualizar
      const { error } = await supabase
        .from('relatorios_portaria')
        .update(dados)
        .eq('id', relatorioEdit.value.id)

      if (error) throw error
      alert('Relatório atualizado com sucesso!')
    } else {
      // Criar novo
      const { error } = await supabase
        .from('relatorios_portaria')
        .insert([dados])

      if (error) throw error
      alert('Relatório criado com sucesso!')
    }

    closeModal()
    fetchRelatorios()
  } catch (error) {
    console.error('Erro ao salvar relatório:', error)
    alert('Erro ao salvar relatório: ' + error.message)
  } finally {
    saving.value = false
  }
}

const editarRelatorio = (relatorio) => {
  relatorioEdit.value = relatorio

  const inicioDate = new Date(relatorio.inicio_plantao)
  formData.value.inicio_data = inicioDate.toISOString().split('T')[0]
  formData.value.inicio_hora = inicioDate.toTimeString().slice(0, 5)

  if (relatorio.fim_plantao) {
    const fimDate = new Date(relatorio.fim_plantao)
    formData.value.fim_data = fimDate.toISOString().split('T')[0]
    formData.value.fim_hora = fimDate.toTimeString().slice(0, 5)
  }

  formData.value.instalacao = relatorio.instalacao
  formData.value.porteiro_anterior_id = relatorio.porteiro_anterior_id || ''
  formData.value.porteiro_proximo_id = relatorio.porteiro_proximo_id || ''
  formData.value.ocorrencias = relatorio.ocorrencias || ''
  formData.value.passagem_plantao = relatorio.passagem_plantao || ''

  showModalNovoRelatorio.value = true
  nextTick(() => {
    initCanvas()
    
    // Carregar assinatura atual
    if (relatorio.assinatura_base64 && ctxAtual) {
      const imgAtual = new Image()
      imgAtual.onload = () => {
        ctxAtual.drawImage(imgAtual, 0, 0)
      }
      imgAtual.src = relatorio.assinatura_base64
    }

    // Carregar assinatura próximo
    if (relatorio.assinatura_proximo_base64 && ctxProximo) {
      const imgProximo = new Image()
      imgProximo.onload = () => {
        ctxProximo.drawImage(imgProximo, 0, 0)
      }
      imgProximo.src = relatorio.assinatura_proximo_base64
    }
  })
}

const verDetalhes = (relatorio) => {
  relatorioDetalhes.value = relatorio
  showModalDetalhes.value = true
}

const closeModal = () => {
  showModalNovoRelatorio.value = false
  relatorioEdit.value = null
  formData.value = {
    inicio_data: '',
    inicio_hora: '',
    fim_data: '',
    fim_hora: '',
    instalacao: '',
    porteiro_anterior_id: '',
    porteiro_proximo_id: '',
    ocorrencias: '',
    passagem_plantao: '',
    assinatura_base64: '',
    assinatura_proximo_base64: ''
  }
}

// 📄 GERAR PDF - ATUALIZADO COM DUAS ASSINATURAS
const gerarPDF = (relatorio) => {
  const doc = new jsPDF()

  // Título
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('RELATÓRIO OPERACIONAL DE PORTARIA', 105, 20, { align: 'center' })

  // Linha
  doc.setLineWidth(0.5)
  doc.line(20, 25, 190, 25)

  // Informações
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')

  let y = 35

  doc.text(`Instalação: ${relatorio.instalacao}`, 20, y)
  y += 10

  doc.text(`Início do Plantão: ${formatDateTime(relatorio.inicio_plantao)}`, 20, y)
  y += 10

  if (relatorio.fim_plantao) {
    doc.text(`Fim do Plantão: ${formatDateTime(relatorio.fim_plantao)}`, 20, y)
    y += 10
  }

  doc.text(`Porteiro Atual: ${getPorteiroNome(relatorio.porteiro_atual_id)}`, 20, y)
  y += 10

  if (relatorio.porteiro_anterior_id) {
    doc.text(`Recebeu de: ${getPorteiroNome(relatorio.porteiro_anterior_id)}`, 20, y)
    y += 10
  }

  if (relatorio.porteiro_proximo_id) {
    doc.text(`Passou para: ${getPorteiroNome(relatorio.porteiro_proximo_id)}`, 20, y)
    y += 10
  }

  y += 5

  // Ocorrências
  if (relatorio.ocorrencias) {
    doc.setFont('helvetica', 'bold')
    doc.text('OCORRÊNCIAS:', 20, y)
    y += 7

    doc.setFont('helvetica', 'normal')
    const ocorrenciasLines = doc.splitTextToSize(relatorio.ocorrencias, 170)
    doc.text(ocorrenciasLines, 20, y)
    y += ocorrenciasLines.length * 7 + 5
  }

  // Passagem de Plantão
  if (relatorio.passagem_plantao) {
    doc.setFont('helvetica', 'bold')
    doc.text('PASSAGEM DE PLANTÃO:', 20, y)
    y += 7

    doc.setFont('helvetica', 'normal')
    const passagemLines = doc.splitTextToSize(relatorio.passagem_plantao, 170)
    doc.text(passagemLines, 20, y)
    y += passagemLines.length * 7 + 5
  }

  // Assinaturas
  y += 10
  doc.setFont('helvetica', 'bold')
  doc.text('ASSINATURAS:', 20, y)
  y += 5

  // Assinatura Porteiro Atual
  if (relatorio.assinatura_base64) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(`Porteiro Atual: ${getPorteiroNome(relatorio.porteiro_atual_id)}`, 20, y)
    y += 5
    doc.addImage(relatorio.assinatura_base64, 'PNG', 20, y, 60, 20)
    y += 25
  }

  // Assinatura Próximo Porteiro
  if (relatorio.assinatura_proximo_base64) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(`Próximo Porteiro: ${getPorteiroNome(relatorio.porteiro_proximo_id)}`, 20, y)
    y += 5
    doc.addImage(relatorio.assinatura_proximo_base64, 'PNG', 20, y, 60, 20)
  }

  // Rodapé
  doc.setFontSize(10)
  doc.setFont('helvetica', 'italic')
  doc.text(`Gerado em: ${formatDateTime(new Date())}`, 105, 280, { align: 'center' })

  // Salvar
  doc.save(`relatorio-${relatorio.id}.pdf`)
}

onMounted(() => {
  fetchRelatorios()
  fetchPorteiros()

  // Preencher data/hora atual
  const agora = new Date()
  formData.value.inicio_data = agora.toISOString().split('T')[0]
  formData.value.inicio_hora = agora.toTimeString().slice(0, 5)
})

// Watch para inicializar canvas quando modal abrir
watch(showModalNovoRelatorio, (newVal) => {
  if (newVal) {
    nextTick(() => {
      initCanvas()
    })
  }
})

// Watch para reinicializar canvas do próximo quando selecionado
watch(() => formData.value.porteiro_proximo_id, (newVal) => {
  if (newVal) {
    nextTick(() => {
      if (canvasAssinaturaProximo.value && !ctxProximo) {
        initCanvas()
      }
    })
  }
})
</script>

<style scoped>
.relatorio-view {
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

.controls {
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.filters {
  display: flex;
  gap: 12px;
}

.filter-select,
.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
}

.filter-select:focus,
.search-input:focus {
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

.relatorios-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.relatorio-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.relatorio-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.relatorio-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #ecf0f1;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.finalizado {
  background: #d4edda;
  color: #155724;
}

.status-badge.em_andamento {
  background: #fff3cd;
  color: #856404;
}

.instalacao-badge {
  padding: 6px 12px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.relatorio-body {
  margin-bottom: 16px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
}

.info-row strong {
  color: #7f8c8d;
}

.relatorio-actions {
  display: flex;
  gap: 8px;
}

.btn-view,
.btn-edit,
.btn-pdf {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-view {
  background: #e3f2fd;
  color: #1976d2;
}

.btn-view:hover {
  background: #1976d2;
  color: white;
}

.btn-edit {
  background: #fff3e0;
  color: #f57c00;
}

.btn-edit:hover {
  background: #f57c00;
  color: white;
}

.btn-pdf {
  background: #ffebee;
  color: #c62828;
}

.btn-pdf:hover {
  background: #c62828;
  color: white;
}

.empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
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
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-large {
  max-width: 800px;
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
  z-index: 10;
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
}

.btn-close:hover {
  color: #2c3e50;
}

.modal-form {
  padding: 24px;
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

.assinatura-label {
  font-size: 16px !important;
  font-weight: 600 !important;
  color: #667eea !important;
}

.assinatura-info {
  background: #f8f9fa;
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 12px;
}

.assinatura-info small {
  color: #6c757d;
  font-size: 13px;
}

.form-group small {
  display: block;
  margin-top: 6px;
  color: #7f8c8d;
  font-size: 12px;
}

.help-text {
  font-style: italic;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  font-family: inherit;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

/* Assinatura */
.assinatura-container {
  position: relative;
}

.canvas-assinatura {
  width: 100%;
  height: 200px;
  border: 3px solid #667eea;
  border-radius: 8px;
  cursor: crosshair;
  background: white;
  touch-action: none;
}

.canvas-proximo {
  border-color: #28a745;
}

.btn-limpar-assinatura {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 8px 16px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  z-index: 10;
}

.btn-limpar-assinatura:hover {
  background: #c0392b;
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

/* Modal Detalhes */
.modal-detalhes {
  max-width: 700px;
}

.detalhes-content {
  padding: 24px;
}

.detalhe-section {
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #ecf0f1;
}

.detalhe-section:last-child {
  border-bottom: none;
}

.detalhe-section h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 16px 0;
}

.detalhe-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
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

.texto-completo {
  color: #2c3e50;
  line-height: 1.6;
  white-space: pre-wrap;
}

.assinatura-item {
  margin-bottom: 20px;
}

.assinatura-titulo {
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 8px;
}

.assinatura-preview {
  max-width: 300px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  padding: 8px;
  background: white;
}

@media (max-width: 768px) {
  .relatorios-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .filters {
    flex-direction: column;
  }
}
</style>