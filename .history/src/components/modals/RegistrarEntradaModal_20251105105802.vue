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
          <div class="search-wrapper">
            <input
              v-model="searchTerm"
              @input="searchColaboradores"
              type="text"
              placeholder="Digite para buscar..."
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
                  <span class="result-details">{{ colab.matricula }} - {{ colab.departamento }}</span>
                </div>
              </div>
            </div>

            <!-- Mensagem quando não encontra -->
            <div v-if="showResults && searchTerm && filteredColaboradores.length === 0" class="no-results">
              Nenhum colaborador encontrado na filial MATRIZ
            </div>
          </div>

          <!-- Colaborador Selecionado -->
          <div v-if="selectedColaborador" class="selected-item">
            <span>{{ selectedColaborador.nome }}</span>
            <button type="button" @click="clearSelection" class="clear-btn">×</button>
          </div>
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
  observacao: ''
})

// Computed
const filteredColaboradores = computed(() => {
  if (!searchTerm.value) return []
  
  const term = searchTerm.value.toLowerCase()
  return colaboradores.value.filter(colab => 
    colab.nome.toLowerCase().includes(term) ||
    colab.matricula?.toLowerCase().includes(term) ||
    colab.departamento?.toLowerCase().includes(term)
  )
})

// Métodos
const loadColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .eq('situacao', 'Ativo')
      .eq('filial', 'MATRIZ')  // ✅ FILTRO ADICIONADO AQUI
      .order('nome')

    if (error) throw error
    
    colaboradores.value = data || []
    console.log('Colaboradores da MATRIZ carregados:', data?.length)
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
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
}

const clearSelection = () => {
  selectedColaborador.value = null
  searchTerm.value = ''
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
          portaria: formData.portaria,
          entrada: entrada.toISOString(),
          observacao: formData.observacao || null,
          criado_por: 'Sistema' // Aqui você pode pegar o usuário logado
        }
      ])
      .select()

    if (error) throw error

    alert('Entrada registrada com sucesso!')
    emit('registered', data)
    resetForm()
    closeModal()
  } catch (error) {
    console.error('Erro ao registrar entrada:', error)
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
  max-height: 200px;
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
}

.no-results {
  padding: 12px;
  text-align: center;
  color: #666;
  font-size: 14px;
}

.selected-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background-color: #e8f5e9;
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
}
</style>