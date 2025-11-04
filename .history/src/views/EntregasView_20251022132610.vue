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
          <span class="stat-value">{{ entregasEntregues }}</span>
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
                <span class="info-label">Departamento:</span>
                <span>{{ entrega.colaboradores?.departamento || '-' }}</span>
              </div>

              <div class="info-item">
                <span class="info-label">Recebido em:</span>
                <span>{{ formatDataHora(entrega.data_recebimento) }}</span>
              </div>

              <div class="info-item">
                <span class="info-label">Recebido por:</span>
                <span>{{ entrega.recebido_por || '-' }}</span>
              </div>

              <div v-if="entrega.entregue" class="info-item">
                <span class="info-label">Entregue em:</span>
                <span>{{ formatDataHora(entrega.data_entrega) }}</span>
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
            <!-- 🔍 Campo de busca do colaborador -->
            <div class="form-group">
              <label>Destinatário *</label>
              <input
                type="text"
                v-model="searchQuery"
                @input="buscarColaboradores"
                placeholder="Digite o nome do colaborador..."
                class="form-input"
                required
              />
              <ul v-if="colaboradores.length && searchQuery" class="search-results">
                <li
                  v-for="colab in colaboradores"
                  :key="colab.id"
                  @click="selecionarColaborador(colab)"
                  class="search-result-item"
                >
                  <strong>{{ colab.nome }}</strong>
                  <span class="result-details">
                    {{ colab.departamento || colab.funcao || 'Sem depto' }} — {{ colab.empresa }}
                  </span>
                </li>
              </ul>
              <div v-if="colaboradorSelecionado" class="selected-item">
                Selecionado: <strong>{{ colaboradorSelecionado.nome }}</strong>
                <button @click="limparColaborador" class="clear-btn">×</button>
              </div>
            </div>

            <div class="form-group">
              <label>Descrição da Entrega *</label>
              <textarea
                v-model="formData.descricao"
                required
                rows="3"
                placeholder="Ex: Pacote dos Correios, Documento, etc..."
                class="form-input"
              ></textarea>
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

const entregas = ref([])
const colaboradores = ref([])
const loading = ref(true)
const salvando = ref(false)
const abaAtiva = ref('pendentes')
const showModalNova = ref(false)
const colaboradorSelecionado = ref(null)
const searchQuery = ref('')

const formData = ref({
  descricao: '',
  recebido_por: ''
})

// --- Computed ---
const entregasPendentes = computed(() => entregas.value.filter(e => !e.entregue).length)
const entregasEntregues = computed(() => {
  const hoje = new Date().toDateString()
  return entregas.value.filter(e => {
    if (!e.data_entrega) return false
    const dataEntrega = new Date(e.data_entrega).toDateString()
    return dataEntrega === hoje
  }).length
})
const entregasFiltradas = computed(() =>
  abaAtiva.value === 'pendentes'
    ? entregas.value.filter(e => !e.entregue)
    : entregas.value
)

// --- Funções ---
const loadEntregas = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('entregas')
      .select(`
        id,
        descricao,
        entregue,
        recebido_por,
        data_recebimento,
        data_entrega,
        colaboradores (nome, departamento)
      `)
      .order('data_recebimento', { ascending: false })

    if (error) throw error
    entregas.value = data || []
  } catch (error) {
    console.error('Erro ao carregar entregas:', error)
    alert('Erro ao carregar entregas')
  } finally {
    loading.value = false
  }
}

// 🔍 Buscar colaboradores
const buscarColaboradores = async () => {
  if (searchQuery.value.length < 2) {
    colaboradores.value = []
    return
  }

  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento, empresa, funcao')
      .ilike('nome', `%${searchQuery.value}%`)
      .order('nome', { ascending: true })

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao buscar colaboradores:', error)
  }
}

const selecionarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  searchQuery.value = colab.nome
  colaboradores.value = []
}

const limparColaborador = () => {
  colaboradorSelecionado.value = null
  searchQuery.value = ''
}

const salvarEntrega = async () => {
  if (!colaboradorSelecionado.value) {
    alert('Por favor, selecione um destinatário')
    return
  }

  salvando.value = true
  try {
    const { error } = await supabase
      .from('entregas')
      .insert([
        {
          destinatario_id: colaboradorSelecionado.value.id,
          descricao: formData.value.descricao,
          recebido_por: formData.value.recebido_por,
          entregue: false
        }
      ])

    if (error) throw error

    alert('Entrega registrada com sucesso!')
    showModalNova.value = false
    resetForm()
    loadEntregas()
  } catch (error) {
    console.error('Erro ao registrar entrega:', error)
    alert('Erro ao registrar entrega')
  } finally {
    salvando.value = false
  }
}

const marcarComoEntregue = async (id) => {
  if (!confirm('Confirma que esta entrega foi entregue?')) return
  try {
    const { error } = await supabase
      .from('entregas')
      .update({
        entregue: true,
        data_entrega: new Date().toISOString()
      })
      .eq('id', id)

    if (error) throw error
    alert('Entrega marcada como entregue!')
    loadEntregas()
  } catch (error) {
    console.error('Erro ao atualizar entrega:', error)
  }
}

const resetForm = () => {
  formData.value = { descricao: '', recebido_por: '' }
  colaboradorSelecionado.value = null
  searchQuery.value = ''
}

const formatDataHora = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('pt-BR')
}

onMounted(() => {
  loadEntregas()
})
</script>

<style scoped>
/* === Geral === */
.entregas-view {
  max-width: 1200px;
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
}

/* === Stats === */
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
  text-align: center;
}

.stat-card.pendentes { border-left: 4px solid #e74c3c; }
.stat-card.entregues { border-left: 4px solid #2ecc71; }

.stat-value { font-size: 36px; font-weight: 700; }
.stat-label { color: #7f8c8d; }

/* === Modal e Busca === */
.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #ddd;
  border-top: none;
  border-radius: 0 0 6px 6px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.search-result-item {
  padding: 10px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s;
}

.search-result-item:hover { background: #f5f5f5; }
.result-details { font-size: 12px; color: #7f8c8d; }

.selected-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #e8f5e9;
  border-radius: 6px;
  margin-top: 8px;
}

.clear-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 24px;
  height: 24px;
}
</style>
