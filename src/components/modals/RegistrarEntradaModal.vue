<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <div class="modal-header">
        <h2>Registrar Entrada - Colaborador</h2>
        <button @click="closeModal" class="close-btn">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-form">
        <!-- ✅ COMPONENTE REUTILIZÁVEL COM BUSCA POR PLACA -->
        <ColaboradorSearchField
          v-model="formData.colaborador_id"
          label="Buscar Colaborador"
          placeholder="Digite nome, matrícula ou placa do veículo..."
          :required="true"
          :show-preview="false"
          :show-empresa="false"
          :show-filial="false"
          :show-situacao="false"
          :load-vehicles="true"
          @change="onColaboradorChange"
        />

        <!-- ✅ SELECT DE VEÍCULO (se tiver mais de 1) -->
        <div v-if="colaboradorSelecionado && colaboradorSelecionado.veiculos && colaboradorSelecionado.veiculos.length > 1" class="form-group">
          <label for="veiculo">Veículo Utilizado (opcional)</label>
          <select v-model="formData.veiculo_id" class="form-control">
            <option value="">Não especificar</option>
            <option v-for="veiculo in colaboradorSelecionado.veiculos" :key="veiculo.id" :value="veiculo.id">
              {{ veiculo.placa }} - {{ veiculo.tipo }} {{ veiculo.modelo }} ({{ veiculo.cor }})
            </option>
          </select>
        </div>

        <!-- Portaria e Data -->
        <div class="form-row">
          <div class="form-group">
            <label for="portaria">Portaria *</label>
            <select v-model="formData.portaria" required class="form-control">
              <option value="">Selecione a portaria</option>
              <option value="Administrativo">Administrativo</option>
              <option value="Manutenção">Manutenção</option>
            </select>
          </div>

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
import { ref, reactive, watch } from 'vue'
import { supabase } from '@/config/supabase'
import ColaboradorSearchField from '@/components/ColaboradorSearchField.vue'

const props = defineProps({
  isOpen: Boolean
})

const emit = defineEmits(['close', 'registered'])

// Estados
const loading = ref(false)
const colaboradorSelecionado = ref(null)

// Dados do formulário
const formData = reactive({
  colaborador_id: null,
  veiculo_id: '',
  portaria: '',
  dataEntrada: new Date().toISOString().split('T')[0],
  horaEntrada: new Date().toTimeString().slice(0, 5),
  observacao: ''
})

// ✅ Quando selecionar colaborador
const onColaboradorChange = (colaborador) => {
  colaboradorSelecionado.value = colaborador
  
  console.log('✅ Colaborador selecionado:', colaborador)
  
  // Se tiver só 1 veículo, seleciona automaticamente
  if (colaborador?.veiculos && colaborador.veiculos.length === 1) {
    formData.veiculo_id = colaborador.veiculos[0].id
    console.log('🚗 Veículo selecionado automaticamente:', colaborador.veiculos[0].placa)
  } else {
    formData.veiculo_id = ''
  }
}

const handleSubmit = async () => {
  if (!formData.colaborador_id) {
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
          colaborador_id: formData.colaborador_id,
          veiculo_id: formData.veiculo_id || null,
          portaria: formData.portaria,
          entrada: entrada.toISOString(),
          observacao: formData.observacao || null,
          criado_por: 'Sistema'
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
  formData.colaborador_id = null
  formData.veiculo_id = ''
  formData.portaria = ''
  formData.dataEntrada = new Date().toISOString().split('T')[0]
  formData.horaEntrada = new Date().toTimeString().slice(0, 5)
  formData.observacao = ''
  colaboradorSelecionado.value = null
}

const closeModal = () => {
  resetForm()
  emit('close')
}

// Watchers
watch(() => props.isOpen, (newVal) => {
  if (!newVal) {
    resetForm()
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

.form-group label {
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