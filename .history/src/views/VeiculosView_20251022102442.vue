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
          <div class="card-icon">
            {{ getTipoIcon(veiculo.tipo) }}
          </div>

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
            <button @click="editarVeiculo(veiculo)" class="btn-edit">
              ✏️ Editar
            </button>
            <button @click="excluirVeiculo(veiculo.id)" class="btn-delete">
              🗑️ Excluir
            </button>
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
                  @input="buscarColaboradores"
                  type="text"
                  placeholder="Digite o nome do colaborador..."
                  class="form-input"
                  autocomplete="off"
                  :disabled="showModalEditar"
                />
                
                <div v-if="showResults && colaboradoresFiltrados.length > 0" class="search-results">
                  <div
                    v-for="colab in colaboradoresFiltrados"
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
                <button v-if="!showModalEditar" type="button" @click="limparSelecao" class="clear-btn">×</button>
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
              <small style="color: #7f8c8d;">Formato: ABC-1234 (antigo) ou ABC1D23 (Mercosul)</small>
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

const veiculosFiltrados = computed(() => {
  let result = [...veiculos.value]

  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.placa?.toLowerCase().includes(term) ||
      v.modelo?.toLowerCase().includes(term) ||
      v.colaborador?.nome?.toLowerCase().includes(term)
    )
  }

  if (filtroTipo.value) {
    result = result.filter(v => v.tipo === filtroTipo.value)
  }

  return result
})

const colaboradoresFiltrados = computed(() => {
  if (!searchColaborador.value) return []
  
  const term = searchColaborador.value.toLowerCase()
  return colaboradores.value.filter(c =>
    c.nome.toLowerCase().includes(term) ||
    c.departamento?.toLowerCase().includes(term)
  )
})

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

const loadColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento')
      .eq('situacao', 'Ativo')
      .order('nome')

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
  }
}

const buscarColaboradores = () => {
  showResults.value = searchColaborador.value.length > 0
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

const formatarPlaca = (event) => {
  let value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  
  // Formato antigo: ABC-1234 (3 letras + 4 números)
  // Formato Mercosul: ABC1D23 (3 letras + 1 número + 1 letra + 2 números)
  
  if (value.length > 3 && value.length <= 7) {
    // Se tem 4 caracteres e o 4º é número, formato antigo
    if (value.length === 4 && /\d/.test(value[3])) {
      value = value.slice(0, 3) + '-' + value.slice(3)
    }
    // Se chegou em 7 sem traço, é Mercosul
    else if (value.length === 7 && !value.includes('-')) {
      // ABC1D23 - não precisa de traço
    }
  }
  
  formData.value.placa = value.slice(0, 8)
}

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
      // Atualizar
      const { error } = await supabase
        .from('veiculos_colaboradores')
        .update(dados)
        .eq('id', veiculoSelecionado.value.id)

      if (error) throw error
      alert('Veículo atualizado com sucesso!')
    } else {
      // Inserir
      const { error } = await supabase
        .from('veiculos_colaboradores')
        .insert([dados])

      if (error) throw error
      alert('Veículo cadastrado com sucesso!')
    }

    fecharModal()
    loadVeiculos()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    
    if (error.code === '23505') {
      alert('Esta placa já está cadastrada!')
    } else {
      alert('Erro ao salvar veículo: ' + error.message)
    }
  } finally {
    salvando.value = false
  }
}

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
    const { error } = await supabase
      .from('veiculos_colaboradores')
      .delete()
      .eq('id', id)

    if (error) throw error

    alert('Veículo excluído com sucesso!')
    loadVeiculos()
  } catch (error) {
    console.error('Erro ao excluir:', error)
    alert('Erro ao excluir veículo: ' + error.message)
  }
}

const fecharModal = () => {
  showModalNovo.value = false
  showModalEditar.value = false
  veiculoSelecionado.value = null
  colaboradorSelecionado.value = null
  searchColaborador.value = ''
  formData.value = {
    tipo: '',
    modelo: '',
    cor: '',
    placa: ''
  }
}

const getTipoIcon = (tipo) => {
  const icons = {
    'Carro': '🚗',
    'Moto': '🏍️',
    'Caminhão': '🚛',
    'Van': '🚐'
  }
  return icons[tipo] || '🚗'
}

onMounted(() => {
  loadVeiculos()
  loadColaboradores()
})
</script>

<style scoped>
.veiculos-view {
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

.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
}

.filter-select {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 180px;
}

.veiculos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
}

.veiculo-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.veiculo-card:hover {
  transform: translateY(-4px);
}

.card-icon {
  font-size: 64px;
  text-align: center;
  padding: 24px;
  background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
}

.card-content {
  padding: 20px;
}

.placa {
  background: #2c3e50;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
  text-align: center;
  font-weight: 700;
  font-size: 18px;
  letter-spacing: 2px;
  margin-bottom: 16px;
  font-family: monospace;
}

.card-content h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 16px 0;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
}

.info-item:last-child {
  border-bottom: none;
}

.label {
  color: #7f8c8d;
  font-weight: 500;
}

.card-actions {
  padding: 16px;
  display: flex;
  gap: 8px;
  border-top: 1px solid #ecf0f1;
}

.btn-edit,
.btn-delete {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit {
  background: #3498db;
  color: white;
}

.btn-edit:hover {
  background: #2980b9;
}

.btn-delete {
  background: #e74c3c;
  color: white;
}

.btn-delete:hover {
  background: #c0392b;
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
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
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
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 32px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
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
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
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
}

.search-wrapper {
  position: relative;
}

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
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.search-result-item:hover {
  background: #f5f5f5;
}

.result-details {
  font-size: 12px;
  color: #666;
}

.selected-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #e3f2fd;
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

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .filters {
    flex-direction: column;
  }

  .veiculos-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>