<template>
  <AppLayout>
    <div class="veiculos-view">
      <div class="header">
        <h1>Gerenciamento de Veículos</h1>
        <button @click="showModalNovo = true" class="btn-primary">
          🚗 Novo Veículo
        </button>
      </div>

      <!-- Filtro -->
      <div class="filters">
        <input
          v-model="searchTerm"
          type="text"
          placeholder="Buscar por placa, modelo ou proprietário..."
          class="search-input"
        />
        <select v-model="filtroTipo" class="filter-select">
          <option value="">Todos os Tipos</option>
          <option value="Carro">Carro</option>
          <option value="Moto">Moto</option>
          <option value="Caminhão">Caminhão</option>
          <option value="Van">Van</option>
        </select>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando...</div>

      <!-- Grid de Veículos -->
      <div v-else class="veiculos-grid">
        <div v-for="veiculo in veiculosFiltrados" :key="veiculo.id" class="veiculo-card">
          <div class="card-icon">{{ getTipoIcon(veiculo.tipo) }}</div>

          <div class="card-content">
            <div class="placa">{{ veiculo.placa || 'SEM PLACA' }}</div>
            <h3>{{ veiculo.modelo || 'Modelo não informado' }}</h3>

            <div class="info-item">
              <span class="label">Proprietário:</span>
              <span>{{ veiculo.colaborador?.nome || 'N/A' }}</span>
            </div>

            <div class="info-item">
              <span class="label">Tipo:</span>
              <span>{{ veiculo.tipo || '-' }}</span>
            </div>

            <div class="info-item">
              <span class="label">Cor:</span>
              <span>{{ veiculo.cor || '-' }}</span>
            </div>
          </div>

          <div class="card-actions">
            <button @click="editarVeiculo(veiculo)" class="btn-edit">✏️ Editar</button>
            <button @click="excluirVeiculo(veiculo.id)" class="btn-delete">🗑️ Excluir</button>
          </div>
        </div>

        <div v-if="veiculosFiltrados.length === 0" class="empty">
          Nenhum veículo encontrado
        </div>
      </div>

      <!-- Modal Novo/Editar -->
      <div v-if="showModalNovo || showModalEditar" class="modal-overlay" @click.self="fecharModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>{{ showModalEditar ? 'Editar' : 'Novo' }} Veículo</h2>
            <button @click="fecharModal" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarVeiculo" class="modal-form">
            <div class="form-group">
              <label>Proprietário (Colaborador) *</label>
              <div class="search-wrapper">
                <input
                  v-model="searchColaborador"
                  @input="debouncedBuscarColaboradores"
                  type="text"
                  placeholder="Digite o nome do colaborador..."
                  class="form-input"
                  autocomplete="off"
                  :disabled="showModalEditar"
                />

                <div
                  v-if="showResults && colaboradores.length > 0"
                  class="search-results"
                >
                  <div
                    v-for="colab in colaboradores"
                    :key="colab.id"
                    @click="selecionarColaborador(colab)"
                    class="search-result-item"
                  >
                    <strong>{{ colab.nome }}</strong>
                    <span class="result-details">{{ colab.departamento }}</span>
                  </div>
                </div>
              </div>

              <div v-if="colaboradorSelecionado" class="selected-item">
                <span>{{ colaboradorSelecionado.nome }}</span>
                <button
                  v-if="!showModalEditar"
                  type="button"
                  @click="limparSelecao"
                  class="clear-btn"
                >
                  ×
                </button>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Tipo *</label>
                <select v-model="formData.tipo" required class="form-input">
                  <option value="">Selecione...</option>
                  <option value="Carro">Carro</option>
                  <option value="Moto">Moto</option>
                  <option value="Caminhão">Caminhão</option>
                  <option value="Van">Van</option>
                </select>
              </div>

              <div class="form-group">
                <label>Cor</label>
                <input v-model="formData.cor" type="text" class="form-input" />
              </div>
            </div>

            <div class="form-group">
              <label>Modelo *</label>
              <input
                v-model="formData.modelo"
                type="text"
                required
                placeholder="Ex: Honda Civic 2020"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Placa *</label>
              <input
                v-model="formData.placa"
                type="text"
                required
                placeholder="ABC-1234 ou ABC1D23"
                maxlength="8"
                class="form-input"
                @input="formatarPlaca"
              />
              <small style="color: #7f8c8d"
                >Formato: ABC-1234 (antigo) ou ABC1D23 (Mercosul)</small
              >
            </div>

            <div class="modal-footer">
              <button type="button" @click="fecharModal" class="btn-secondary">
                Cancelar
              </button>
              <button type="submit" class="btn-primary" :disabled="salvando">
                {{ salvando ? 'Salvando...' : 'Salvar' }}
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

// ====== VARIÁVEIS ======
const veiculos = ref([])
const colaboradores = ref([])
const loading = ref(true)
const salvando = ref(false)
const searchTerm = ref('')
const filtroTipo = ref('')
const showModalNovo = ref(false)
const showModalEditar = ref(false)
const veiculoSelecionado = ref(null)

const searchColaborador = ref('')
const showResults = ref(false)
const colaboradorSelecionado = ref(null)

const formData = ref({
  tipo: '',
  modelo: '',
  cor: '',
  placa: ''
})

// ====== FILTROS ======
const veiculosFiltrados = computed(() => {
  let result = [...veiculos.value]
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(
      (v) =>
        v.placa?.toLowerCase().includes(term) ||
        v.modelo?.toLowerCase().includes(term) ||
        v.colaborador?.nome?.toLowerCase().includes(term)
    )
  }
  if (filtroTipo.value) {
    result = result.filter((v) => v.tipo === filtroTipo.value)
  }
  return result
})

// ====== CARREGAR VEÍCULOS ======
const loadVeiculos = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('veiculos_colaboradores')
      .select('*, colaborador:colaboradores(nome, departamento)')
      .order('placa')

    if (error) throw error
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
    alert('Erro ao carregar veículos')
  } finally {
    loading.value = false
  }
}

// ====== BUSCA DINÂMICA DE COLABORADORES ======
let debounceTimeout = null
const debouncedBuscarColaboradores = () => {
  clearTimeout(debounceTimeout)
  debounceTimeout = setTimeout(buscarColaboradores, 400)
}

const buscarColaboradores = async () => {
  const termo = searchColaborador.value.trim()
  if (termo.length < 2) {
    showResults.value = false
    colaboradores.value = []
    return
  }
  showResults.value = true

  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento')
      .ilike('nome', `%${termo}%`)
      .eq('situacao', 'Ativo')
      .order('nome')
      .limit(10)

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao buscar colaboradores:', error)
  }
}

const selecionarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  searchColaborador.value = colab.nome
  showResults.value = false
}

const limparSelecao = () => {
  colaboradorSelecionado.value = null
  searchColaborador.value = ''
}

// ====== SALVAR VEÍCULO ======
const salvarVeiculo = async () => {
  if (!colaboradorSelecionado.value) {
    alert('Por favor, selecione um colaborador')
    return
  }

  salvando.value = true
  try {
    const dados = {
      colaborador_id: colaboradorSelecionado.value.id,
      ...formData.value
    }

    if (showModalEditar.value && veiculoSelecionado.value) {
      const { error } = await supabase
        .from('veiculos_colaboradores')
        .update(dados)
        .eq('id', veiculoSelecionado.value.id)
      if (error) throw error
      alert('Veículo atualizado com sucesso!')
    } else {
      const { error } = await supabase.from('veiculos_colaboradores').insert([dados])
      if (error) throw error
      alert('Veículo cadastrado com sucesso!')
    }

    fecharModal()
    loadVeiculos()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    alert('Erro ao salvar veículo: ' + error.message)
  } finally {
    salvando.value = false
  }
}

// ====== EDITAR / EXCLUIR ======
const editarVeiculo = (veiculo) => {
  veiculoSelecionado.value = veiculo
  formData.value = {
    tipo: veiculo.tipo,
    modelo: veiculo.modelo,
    cor: veiculo.cor,
    placa: veiculo.placa
  }
  colaboradorSelecionado.value = veiculo.colaborador
  searchColaborador.value = veiculo.colaborador?.nome || ''
  showModalEditar.value = true
}

const excluirVeiculo = async (id) => {
  if (!confirm('Tem certeza que deseja excluir este veículo?')) return
  try {
    const { error } = await supabase.from('veiculos_colaboradores').delete().eq('id', id)
    if (error) throw error
    alert('Veículo excluído com sucesso!')
    loadVeiculos()
  } catch (error) {
    console.error('Erro ao excluir:', error)
    alert('Erro ao excluir veículo: ' + error.message)
  }
}

// ====== UTILITÁRIOS ======
const formatarPlaca = (event) => {
  let value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (value.length > 3 && value.length <= 7) {
    if (value.length === 4 && /\d/.test(value[3])) value = value.slice(0, 3) + '-' + value.slice(3)
  }
  formData.value.placa = value.slice(0, 8)
}

const fecharModal = () => {
  showModalNovo.value = false
  showModalEditar.value = false
  veiculoSelecionado.value = null
  colaboradorSelecionado.value = null
  searchColaborador.value = ''
  formData.value = { tipo: '', modelo: '', cor: '', placa: '' }
}

const getTipoIcon = (tipo) => {
  const icons = { Carro: '🚗', Moto: '🏍️', Caminhão: '🚛', Van: '🚐' }
  return icons[tipo] || '🚗'
}

onMounted(() => {
  loadVeiculos()
})
</script>

<style scoped>
/* mantém exatamente o mesmo estilo que você já tinha */
</style>
