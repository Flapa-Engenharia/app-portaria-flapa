<template>
  <AppLayout>
    <div class="entregas-view">
      <div class="header">
        <h1>Controle de Entregas</h1>
        <button @click="showModalNova = true" class="btn-primary">
          📦 Nova Entrega
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card pendentes">
          <span class="stat-value">{{ entregasPendentes }}</span>
          <span class="stat-label">Pendentes</span>
        </div>
        <div class="stat-card entregues">
          <span class="stat-value">{{ entregasEntreguesHoje }}</span>
          <span class="stat-label">Entregues Hoje</span>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          :class="['tab', { active: abaAtiva === 'pendentes' }]"
          @click="abaAtiva = 'pendentes'"
        >
          Pendentes ({{ entregasPendentes }})
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'todas' }]"
          @click="abaAtiva = 'todas'"
        >
          Todas
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando...</div>

      <!-- Lista -->
      <div v-else class="entregas-list">
        <div v-for="entrega in entregasFiltradas" :key="entrega.id" class="entrega-card">
          <div class="card-icon">
            <span v-if="entrega.entregue">✅</span>
            <span v-else>📦</span>
          </div>

          <div class="card-content">
            <div class="card-header-info">
              <h3>{{ entrega.colaboradores?.nome || 'Destinatário não encontrado' }}</h3>
              <span v-if="entrega.entregue" class="badge-entregue">Entregue</span>
              <span v-else class="badge-pendente">Pendente</span>
            </div>

            <p class="descricao">{{ entrega.descricao }}</p>

            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">📋 Departamento:</span>
                <span>{{ entrega.colaboradores?.departamento || '-' }}</span>
              </div>

              <div class="info-item">
                <span class="info-label">📦 Tipo:</span>
                <span>{{ entrega.tipo_entrega || 'Pacote' }}</span>
              </div>

              <div v-if="entrega.transportadora" class="info-item">
                <span class="info-label">🚚 Transportadora:</span>
                <span>{{ entrega.transportadora }}</span>
              </div>

              <div v-if="entrega.codigo_rastreio" class="info-item">
                <span class="info-label">🔍 Rastreio:</span>
                <span class="codigo-rastreio">{{ entrega.codigo_rastreio }}</span>
              </div>

              <div class="info-item">
                <span class="info-label">📅 Recebido em:</span>
                <span>{{ formatDataHoraBrasil(entrega.data_recebimento) }}</span>
              </div>

              <div class="info-item">
                <span class="info-label">👤 Recebido por:</span>
                <span>{{ entrega.recebido_por || '-' }}</span>
              </div>

              <div v-if="entrega.entregue" class="info-item success">
                <span class="info-label">✅ Entregue em:</span>
                <span>{{ formatDataHoraBrasil(entrega.data_entrega) }}</span>
              </div>

              <div v-if="entrega.observacao" class="info-item full-width">
                <span class="info-label">📝 Observação:</span>
                <span>{{ entrega.observacao }}</span>
              </div>
            </div>
          </div>

          <div v-if="!entrega.entregue" class="card-actions">
            <button @click="marcarComoEntregue(entrega.id)" class="btn-entregar">
              ✓ Marcar como Entregue
            </button>
          </div>
        </div>

        <div v-if="entregasFiltradas.length === 0" class="empty">
          Nenhuma entrega {{ abaAtiva === 'pendentes' ? 'pendente' : 'encontrada' }}
        </div>
      </div>

      <!-- Modal Nova Entrega -->
      <div v-if="showModalNova" class="modal-overlay" @click.self="showModalNova = false">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Registrar Nova Entrega</h2>
            <button @click="showModalNova = false" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarEntrega" class="modal-form">
            <div class="form-group">
              <label>Destinatário *</label>
              <select v-model="colaboradorSelecionado" class="form-input" required>
                <option value="">Selecione o colaborador...</option>
                <option
                  v-for="colab in colaboradores"
                  :key="colab.id"
                  :value="colab"
                >
                  {{ colab.nome }} — {{ colab.departamento || 'Sem depto.' }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>Tipo de Entrega *</label>
              <select v-model="formData.tipo_entrega" class="form-input" required>
                <option value="">Selecione...</option>
                <option value="Documento">📄 Documento</option>
                <option value="Pacote">📦 Pacote</option>
                <option value="Equipamento">💻 Equipamento</option>
                <option value="Outros">📋 Outros</option>
              </select>
            </div>

            <div class="form-group">
              <label>Descrição da Entrega *</label>
              <textarea
                v-model="formData.descricao"
                required
                rows="3"
                placeholder="Ex: Notebook Dell, Documentos RH, Pacote Amazon..."
                class="form-input"
              ></textarea>
            </div>

            <div class="form-group">
              <label>Transportadora</label>
              <input
                v-model="formData.transportadora"
                type="text"
                placeholder="Ex: Correios, Jadlog, DHL..."
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Código de Rastreio</label>
              <input
                v-model="formData.codigo_rastreio"
                type="text"
                placeholder="Ex: AA123456789BR"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Quem recebeu? *</label>
              <input
                v-model="formData.recebido_por"
                type="text"
                required
                placeholder="Nome do porteiro"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Observações</label>
              <textarea
                v-model="formData.observacao"
                rows="2"
                placeholder="Informações adicionais..."
                class="form-input"
              ></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" @click="showModalNova = false" class="btn-secondary">
                Cancelar
              </button>
              <button type="submit" class="btn-primary" :disabled="salvando">
                {{ salvando ? 'Salvando...' : 'Registrar Entrega' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import { useToast } from 'vue-toastification'

const toast = useToast()

const entregas = ref([])
const colaboradores = ref([])
const loading = ref(true)
const salvando = ref(false)
const abaAtiva = ref('pendentes')
const showModalNova = ref(false)
const colaboradorSelecionado = ref(null)

const formData = ref({
  descricao: '',
  tipo_entrega: '',
  transportadora: '',
  codigo_rastreio: '',
  recebido_por: '',
  observacao: ''
})

// 🕒 FUNÇÃO PARA GERAR TIMESTAMP LOCAL CORRETO (BRT - UTC-3)
const getLocalTimestamp = () => {
  const now = new Date()
  // Converter para horário de Brasília (UTC-3)
  const brTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  // Formato ISO sem timezone
  return brTime.toISOString().slice(0, 19).replace('T', ' ')
}

// 🕒 FORMATAR DATA/HORA NO PADRÃO BRASILEIRO
const formatDataHoraBrasil = (dateStr) => {
  if (!dateStr) return '-'
  
  try {
    // Parse da string de data
    const date = new Date(dateStr)
    
    // Verificar se é válida
    if (isNaN(date.getTime())) return '-'
    
    // Formatar para padrão brasileiro
    return date.toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (error) {
    console.error('Erro ao formatar data:', error)
    return '-'
  }
}

const entregasPendentes = computed(() => 
  entregas.value.filter(e => !e.entregue).length
)

const entregasEntreguesHoje = computed(() => {
  const hoje = new Date().toLocaleDateString('pt-BR')
  return entregas.value.filter(e => {
    if (!e.data_entrega) return false
    const dataEntrega = new Date(e.data_entrega).toLocaleDateString('pt-BR')
    return dataEntrega === hoje
  }).length
})

const entregasFiltradas = computed(() =>
  abaAtiva.value === 'pendentes'
    ? entregas.value.filter(e => !e.entregue)
    : entregas.value
)

const loadEntregas = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('entregas')
      .select(`
        id,
        descricao,
        tipo_entrega,
        transportadora,
        codigo_rastreio,
        entregue,
        recebido_por,
        data_recebimento,
        data_entrega,
        observacao,
        colaboradores (nome, departamento)
      `)
      .order('data_recebimento', { ascending: false })

    if (error) throw error
    entregas.value = data || []
  } catch (error) {
    console.error('Erro ao carregar entregas:', error)
    toast.error('Erro ao carregar entregas')
  } finally {
    loading.value = false
  }
}

const loadColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento')
      .order('nome', { ascending: true })

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
    toast.error('Erro ao carregar colaboradores')
  }
}

const salvarEntrega = async () => {
  if (!colaboradorSelecionado.value) {
    toast.warning('Por favor, selecione um destinatário')
    return
  }

  salvando.value = true
  try {
    const dados = {
      destinatario_id: colaboradorSelecionado.value.id,
      descricao: formData.value.descricao,
      tipo_entrega: formData.value.tipo_entrega,
      transportadora: formData.value.transportadora || null,
      codigo_rastreio: formData.value.codigo_rastreio || null,
      recebido_por: formData.value.recebido_por,
      observacao: formData.value.observacao || null,
      entregue: false,
      data_recebimento: getLocalTimestamp()
    }

    const { error } = await supabase
      .from('entregas')
      .insert([dados])

    if (error) throw error

    toast.success('✅ Entrega registrada com sucesso!')
    showModalNova.value = false
    resetForm()
    await loadEntregas()
  } catch (error) {
    console.error('Erro ao registrar entrega:', error)
    toast.error('Erro ao registrar entrega')
  } finally {
    salvando.value = false
  }
}

const marcarComoEntregue = async (id) => {
  if (!confirm('Confirma que esta entrega foi entregue ao destinatário?')) return
  
  try {
    const { error } = await supabase
      .from('entregas')
      .update({
        entregue: true,
        data_entrega: getLocalTimestamp()
      })
      .eq('id', id)

    if (error) throw error
    
    toast.success('✅ Entrega marcada como entregue!')
    await loadEntregas()
  } catch (error) {
    console.error('Erro ao atualizar:', error)
    toast.error('Erro ao marcar como entregue')
  }
}

const resetForm = () => {
  formData.value = {
    descricao: '',
    tipo_entrega: '',
    transportadora: '',
    codigo_rastreio: '',
    recebido_por: '',
    observacao: ''
  }
  colaboradorSelecionado.value = null
}

onMounted(() => {
  loadEntregas()
  loadColaboradores()
})
</script>

<style scoped>
.entregas-view {
  max-width: 1200px;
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
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.stat-card.pendentes { border-left: 4px solid #e74c3c; }
.stat-card.entregues { border-left: 4px solid #2ecc71; }

.stat-value {
  font-size: 36px;
  font-weight: 700;
  color: #2c3e50;
}

.stat-label {
  font-size: 14px;
  color: #7f8c8d;
}

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.tab {
  padding: 12px 24px;
  background: white;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
  transition: all 0.2s;
}

.tab:hover {
  border-color: #3498db;
}

.tab.active {
  background: #3498db;
  border-color: #3498db;
  color: white;
}

.entregas-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.entrega-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  gap: 20px;
  padding: 20px;
  transition: transform 0.2s ease;
}

.entrega-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card-icon {
  font-size: 48px;
  flex-shrink: 0;
}

.card-content {
  flex: 1;
}

.card-header-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.card-header-info h3 {
  margin: 0;
  font-size: 18px;
  color: #2c3e50;
}

.badge-entregue {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  background: #e8f5e9;
  color: #2e7d32;
}

.badge-pendente {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  background: #ffebee;
  color: #c62828;
}

.descricao {
  color: #7f8c8d;
  margin: 0 0 16px 0;
  font-weight: 500;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item.full-width {
  grid-column: 1 / -1;
}

.info-item.success {
  background: #e8f5e9;
  padding: 8px 12px;
  border-radius: 8px;
}

.info-label {
  font-size: 12px;
  color: #7f8c8d;
  font-weight: 600;
}

.codigo-rastreio {
  font-family: monospace;
  background: #f8f9fa;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.card-actions {
  display: flex;
  align-items: center;
}

.btn-entregar {
  padding: 12px 24px;
  background: #2ecc71;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.btn-entregar:hover {
  background: #27ae60;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(46, 204, 113, 0.3);
}

.btn-primary {
  padding: 12px 24px;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(52, 152, 219, 0.3);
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

.loading,
.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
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
  backdrop-filter: blur(4px);
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 32px;
  width: 100%;
  max-width: 600px;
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
}

.close-btn:hover {
  color: #2c3e50;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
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
  font-family: inherit;
  transition: border-color 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #3498db;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .entregas-view {
    padding: 16px;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .entrega-card {
    flex-direction: column;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .card-actions {
    justify-content: stretch;
  }

  .btn-entregar {
    width: 100%;
  }
}
</style>