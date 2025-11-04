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

      <div v-if="loading" class="loading">Carregando...</div>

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

      <!-- Modal -->
      <div v-if="showModalNova" class="modal-overlay" @click.self="showModalNova = false">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Registrar Nova Entrega</h2>
            <button @click="showModalNova = false" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarEntrega" class="modal-form">
            <div class="form-group">
              <label>Destinatário *</label>
              <input
                v-model="searchQuery"
                @input="debouncedBuscarColaboradores"
                type="text"
                placeholder="Digite o nome do colaborador..."
                class="form-input"
                autocomplete="off"
              />

              <ul v-if="colaboradores.length > 0" class="search-results">
                <li
                  v-for="colab in colaboradores"
                  :key="colab.id"
                  @click="selecionarColaborador(colab)"
                >
                  {{ colab.nome }} — {{ colab.departamento || 'Sem depto.' }}
                </li>
              </ul>

              <div v-if="colaboradorSelecionado" class="selected-colab">
                Selecionado: <strong>{{ colaboradorSelecionado.nome }}</strong>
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

// debounce para evitar várias requisições
let debounceTimer = null
const debounce = (fn, delay = 400) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(fn, delay)
}

// refs principais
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

// computeds
const entregasPendentes = computed(() => entregas.value.filter(e => !e.entregue).length)
const entregasEntregues = computed(() => {
  const hoje = new Date().toDateString()
  return entregas.value.filter(e => {
    if (!e.data_entrega) return false
    return new Date(e.data_entrega).toDateString() === hoje
  }).length
})
const entregasFiltradas = computed(() =>
  abaAtiva.value === 'pendentes'
    ? entregas.value.filter(e => !e.entregue)
    : entregas.value
)

// carregar entregas
const loadEntregas = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('entregas')
      .select(`
        id, descricao, entregue, recebido_por,
        data_recebimento, data_entrega,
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

// busca com debounce
const debouncedBuscarColaboradores = () => debounce(buscarColaboradores, 400)

// buscar colaboradores
const buscarColaboradores = async () => {
  if (searchQuery.value.trim().length < 2) {
    colaboradores.value = []
    return
  }

  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento')
      .ilike('nome', `%${searchQuery.value}%`)
      .order('nome', { ascending: true })

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao buscar colaboradores:', error)
    alert('Erro ao buscar colaboradores no Supabase.')
  }
}

const selecionarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  searchQuery.value = colab.nome
  colaboradores.value = []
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
  if (!confirm('Confirma que esta entrega foi entregue ao destinatário?')) return
  try {
    const { error } = await supabase
      .from('entregas')
      .update({ entregue: true, data_entrega: new Date().toISOString() })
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

onMounted(() => loadEntregas())
</script>

<style scoped>
.search-results {
  position: absolute;
  background: white;
  border: 1px solid #ddd;
  border-radius: 6px;
  margin-top: 4px;
  width: 100%;
  max-height: 200px;
  overflow-y: auto;
  list-style: none;
  padding: 0;
  z-index: 20;
}
.search-results li {
  padding: 8px 10px;
  cursor: pointer;
}
.search-results li:hover {
  background: #f5f5f5;
}
.selected-colab {
  margin-top: 6px;
  font-size: 14px;
  color: #333;
}
</style>
