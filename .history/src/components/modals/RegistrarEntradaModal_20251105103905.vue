<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <div class="modal-header">
        <h2>Registrar Entrada - Colaborador</h2>
        <button @click="closeModal" class="close-btn">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-form">
        <!-- Buscar Colaborador -->
        <div class="form-group">
          <label for="colaborador">Buscar Colaborador *</label>
          <div class="search-hint">
            💡 Dica: Você pode buscar por nome, matrícula, departamento ou placa do veículo
          </div>
          <div class="search-wrapper">
            <input
              v-model="searchTerm"
              @input="searchColaboradores"
              type="text"
              placeholder="Digite nome, matrícula, departamento ou placa..."
              class="form-control"
              autocomplete="off"
            />
            
            <!-- Dropdown de Resultados -->
            <div v-if="showResults && filteredColaboradores.length > 0" class="search-results">
              <div
                v-for="colab in filteredColaboradores"
                :key="colab.id"
                @click="selectColaborador(colab)"
                class="search-result-item"
              >
                <div class="result-info">
                  <strong>{{ colab.nome }}</strong>
                  <div class="result-details">
                    <span>📋 {{ colab.matricula }}</span>
                    <span v-if="colab.departamento">• {{ colab.departamento }}</span>
                  </div>
                  <!-- Mostrar veículos do colaborador -->
                  <div v-if="colab.veiculos && colab.veiculos.length > 0" class="result-vehicles">
                    <span v-for="veiculo in colab.veiculos" :key="veiculo.id" class="vehicle-badge">
                      🚗 {{ veiculo.placa }} - {{ veiculo.modelo }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Mensagem quando não encontra -->
            <div v-if="showResults && searchTerm && filteredColaboradores.length === 0" class="no-results">
              <div class="no-results-icon">🔍</div>
              <p>Nenhum colaborador encontrado na filial MATRIZ</p>
              <small>Tente buscar por nome, matrícula, departamento ou placa do veículo</small>
            </div>
          </div>

          <!-- Colaborador Selecionado -->
          <div v-if="selectedColaborador" class="selected-item">
            <div class="selected-info">
              <strong>{{ selectedColaborador.nome }}</strong>
              <span class="selected-details">{{ selectedColaborador.matricula }} - {{ selectedColaborador.departamento }}</span>
              <!-- Mostrar veículos do colaborador selecionado -->
              <div v-if="selectedColaborador.veiculos && selectedColaborador.veiculos.length > 0" class="selected-vehicles">
                <span v-for="veiculo in selectedColaborador.veiculos" :key="veiculo.id" class="vehicle-tag">
                  🚗 {{ veiculo.placa }} - {{ veiculo.tipo }} {{ veiculo.modelo }}
                </span>
              </div>
            </div>
            <button type="button" @click="clearSelection" class="clear-btn">×</button>
          </div>
        </div>

        <!-- Veículo (opcional - se quiser registrar qual veículo específico) -->
        <div v-if="selectedColaborador && selectedColaborador.veiculos && selectedColaborador.veiculos.length > 1" class="form-group">
          <label for="veiculo">Veículo Utilizado (opcional)</label>
          <select v-model="formData.veiculo_id" class="form-control">
            <option value="">Não especificar</option>
            <option v-for="veiculo in selectedColaborador.veiculos" :key="veiculo.id" :value="veiculo.id">
              {{ veiculo.placa }} - {{ veiculo.tipo }} {{ veiculo.modelo }} ({{ veiculo.cor }})
            </option>
          </select>
        </div>

        <!-- Portaria -->
        <div class="form-row">
          <div class="form-group">
            <label for="portaria">Portaria *</label>
            <select v-model="formData.portaria" required class="form-control">
              <option value="">Selecione a portaria</option>
              <option value="Administrativo">Administrativo</option>
              <option value="Manutenção">Manutenção</option>
            </select>
          </div>

          <!-- Data de Entrada -->
          <div class="form-group">
            <label for="dataEntrada">Data de Entrada *</label>
            <input
              v-model="formData.dataEntrada"
              type="date"
              required
              class="form-control"
            />
          </div>
        </div>

        <!-- Hora de Entrada -->
        <div class="form-group">
          <label for="horaEntrada">Hora de Entrada *</label>
          <input
            v-model="formData.horaEntrada"
            type="time"
            required
            class="form-control"
          />
        </div>

        <!-- Observações -->
        <div class="form-group">
          <label for="observacao">Observações</label>
          <textarea
            v-model="formData.observacao"
            placeholder="Digite observações adicionais (opcional)"
            rows="4"
            class="form-control"
          ></textarea>
        </div>

        <!-- Botões -->
        <div class="modal-footer">
          <button type="button" @click="closeModal" class="btn btn-secondary">
            Cancelar
          </button>
          <button type="submit" :disabled="loading" class="btn btn-primary">
            <span v-if="loading">Registrando...</span>
            <span v-else>✓ Registrar</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { supabase } from '@/config/supabase'

const props = defineProps({
  isOpen: Boolean
})

const emit = defineEmits(['close', 'registered'])

// Estados
const searchTerm = ref('')
const colaboradores = ref([])
const selectedColaborador = ref(null)
const showResults = ref(false)
const loading = ref(false)

// Dados do formulário
const formData = reactive({
  portaria: '',
  dataEntrada: new Date().toISOString().split('T')[0],
  horaEntrada: new Date().toTimeString().slice(0, 5),
  observacao: '',
  veiculo_id: '' // ✅ NOVO: para registrar qual veículo foi usado
})

// ✅ ATUALIZADO: Computed com busca por placa
const filteredColaboradores = computed(() => {
  if (!searchTerm.value) return []
  
  const term = searchTerm.value.toLowerCase()
  
  return colaboradores.value.filter(colab => {
    // Buscar no nome
    const nomeMatch = colab.nome.toLowerCase().includes(term)
    
    // Buscar na matrícula
    const matriculaMatch = colab.matricula?.toLowerCase().includes(term)
    
    // Buscar no departamento
    const departamentoMatch = colab.departamento?.toLowerCase().includes(term)
    
    // ✅ NOVO: Buscar na placa dos veículos
    const placaMatch = colab.veiculos?.some(veiculo => 
      veiculo.placa?.toLowerCase().includes(term)
    )
    
    // ✅ NOVO: Buscar no modelo dos veículos
    const modeloMatch = colab.veiculos?.some(veiculo => 
      veiculo.modelo?.toLowerCase().includes(term)
    )
    
    return nomeMatch || matriculaMatch || departamentoMatch || placaMatch || modeloMatch
  })
})

// ✅ ATUALIZADO: Carregar colaboradores com veículos
const loadColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select(`
        *,
        veiculos:veiculos_colaboradores(
          id,
          tipo,
          modelo,
          cor,
          placa,
          marca
        )
      `)
      .eq('situacao', 'Ativo')
      .eq('filial', 'MATRIZ')
      .order('nome')

    if (error) throw error
    
    colaboradores.value = data || []
    console.log('✅ Colaboradores da MATRIZ carregados:', data?.length)
    console.log('📋 Colaboradores com veículos:', data?.filter(c => c.veiculos?.length > 0).length)
  } catch (error) {
    console.error('❌ Erro ao carregar colaboradores:', error)
    alert('Erro ao carregar colaboradores')
  }
}

const searchColaboradores = () => {
  showResults.value = searchTerm.value.length > 0
}

const selectColaborador = (colab) => {
  selectedColaborador.value = colab
  searchTerm.value = colab.nome
  showResults.value = false
  
  // ✅ Se o colaborador só tem 1 veículo, seleciona automaticamente
  if (colab.veiculos && colab.veiculos.length === 1) {
    formData.veiculo_id = colab.veiculos[0].id
  }
}

const clearSelection = () => {
  selectedColaborador.value = null
  searchTerm.value = ''
  formData.veiculo_id = ''
}

const handleSubmit = async () => {
  if (!selectedColaborador.value) {
    alert('Por favor, selecione um colaborador')
    return
  }

  loading.value = true

  try {
    // Combinar data e hora
    const entrada = new Date(`${formData.dataEntrada}T${formData.horaEntrada}`)

    const { data, error } = await supabase
      .from('registros_portaria')
      .insert([
        {
          colaborador_id: selectedColaborador.value.id,
          veiculo_id: formData.veiculo_id || null, // ✅ NOVO: registrar veículo
          portaria: formData.portaria,
          entrada: entrada.toISOString(),
          observacao: formData.observacao || null,
          criado_por: 'Sistema' // Aqui você pode pegar o usuário logado
        }
      ])
      .select()

    if (error) throw error

    alert('✅ Entrada registrada com sucesso!')
    emit('registered', data)
    resetForm()
    closeModal()
  } catch (error) {
    console.error('❌ Erro ao registrar entrada:', error)
    alert('Erro ao registrar entrada: ' + error.message)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  selectedColaborador.value = null
  searchTerm.value = ''
  formData.portaria = ''
  formData.dataEntrada = new Date().toISOString().split('T')[0]
  formData.horaEntrada = new Date().toTimeString().slice(0, 5)
  formData.observacao = ''
  formData.veiculo_id = ''
}

const closeModal = () => {
  resetForm()
  emit('close')
}

// Lifecycle
onMounted(() => {
  loadColaboradores()
})

// Watchers
watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    loadColaboradores()
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  padding: 24px;
  width: 90%;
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
  font-size: 20px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #333;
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

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

label {
  font-weight: 500;
  color: #333;
  font-size: 14px;
}

/* ✅ NOVO: Dica de busca */
.search-hint {
  font-size: 12px;
  color: #666;
  padding: 8px 12px;
  background: #f0f9ff;
  border-radius: 6px;
  border-left: 3px solid #3b82f6;
}

.form-control {
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-control:focus {
  outline: none;
  border-color: #4CAF50;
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
  max-height: 300px;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.search-result-item {
  padding: 12px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s;
}

.search-result-item:hover {
  background-color: #f5f5f5;
}

.search-result-item:last-child {
  border-bottom: none;
}

.result-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-details {
  font-size: 12px;
  color: #666;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* ✅ NOVO: Estilo dos veículos nos resultados */
.result-vehicles {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.vehicle-badge {
  font-size: 11px;
  padding: 4px 8px;
  background: #e8f5e9;
  color: #2e7d32;
  border-radius: 12px;
  font-weight: 500;
}

.no-results {
  padding: 24px 12px;
  text-align: center;
  color: #666;
}

.no-results-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.no-results p {
  margin: 0 0 4px 0;
  font-weight: 500;
}

.no-results small {
  font-size: 12px;
  color: #999;
}

.selected-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12px;
  background-color: #e8f5e9;
  border-radius: 6px;
  margin-top: 8px;
  border: 2px solid #4CAF50;
}

.selected-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.selected-info strong {
  color: #2e7d32;
}

.selected-details {
  font-size: 12px;
  color: #666;
}

/* ✅ NOVO: Estilo dos veículos do colaborador selecionado */
.selected-vehicles {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
}

.vehicle-tag {
  font-size: 12px;
  padding: 4px 8px;
  background: #fff;
  border: 1px solid #4CAF50;
  border-radius: 4px;
  color: #2e7d32;
  font-weight: 500;
  display: inline-block;
}

.clear-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
}

.clear-btn:hover {
  color: #333;
}

textarea.form-control {
  resize: vertical;
  font-family: inherit;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #333;
}

.btn-secondary:hover {
  background-color: #e0e0e0;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #45a049;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .result-details {
    flex-direction: column;
    gap: 2px;
  }
}
</style>