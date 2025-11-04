<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2>{{ veiculoEdit ? '✏️ Editar Veículo' : '➕ Novo Veículo' }}</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <form @submit.prevent="salvar" class="modal-form">
        <!-- Informações Básicas -->
        <div class="form-section">
          <h3 class="section-title">🚗 Informações Básicas</h3>
          
          <div class="form-row">
            <div class="form-group">
              <label>Placa *</label>
              <input
                v-model="formData.placa"
                type="text"
                required
                maxlength="8"
                placeholder="ABC-1234"
                class="form-input"
                @input="formatarPlaca"
              />
            </div>

            <div class="form-group">
              <label>Tipo *</label>
              <select v-model="formData.tipo" required class="form-input">
                <option value="">Selecione...</option>
                <option value="Carro">🚗 Carro</option>
                <option value="Van">🚐 Van</option>
                <option value="Caminhonete">🚙 Caminhonete</option>
                <option value="Moto">🏍️ Moto</option>
                <option value="Caminhão">🚚 Caminhão</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Marca *</label>
              <input
                v-model="formData.marca"
                type="text"
                required
                placeholder="Ex: Chevrolet"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Modelo *</label>
              <input
                v-model="formData.modelo"
                type="text"
                required
                placeholder="Ex: Onix"
                class="form-input"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Ano *</label>
              <input
                v-model.number="formData.ano"
                type="number"
                required
                min="1990"
                :max="anoAtual + 1"
                placeholder="2023"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Cor *</label>
              <input
                v-model="formData.cor"
                type="text"
                required
                placeholder="Ex: Branco"
                class="form-input"
              />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>KM Atual *</label>
              <input
                v-model.number="formData.km_atual"
                type="number"
                required
                min="0"
                placeholder="25000"
                class="form-input"
              />
              <small class="form-hint">KM atual do veículo</small>
            </div>

            <div class="form-group">
              <label>Status</label>
              <select v-model="formData.status" class="form-input">
                <option value="disponivel">✅ Disponível</option>
                <option value="manutencao">🔧 Manutenção</option>
                <option value="inativo">❌ Inativo</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Responsável -->
        <div class="form-section">
          <h3 class="section-title">👤 Responsável pelo Veículo</h3>
          
          <ColaboradorSearchField
            v-model="formData.responsavel_id"
            label="Colaborador Responsável"
            :required="true"
            :show-preview="true"
            :show-empresa="false"
            :show-filial="false"
            :show-matricula="false"
            :show-situacao="false"
            @change="onResponsavelChange"
          />
          
          <small class="form-hint">
            Colaborador responsável principal por este veículo
          </small>
        </div>

        <!-- Observações -->
        <div class="form-group">
          <label>Observações</label>
          <textarea
            v-model="formData.observacao"
            rows="3"
            placeholder="Ex: Veículo em bom estado, uso exclusivo manutenção..."
            class="form-input"
          ></textarea>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button type="button" @click="$emit('close')" class="btn-secondary">
            Cancelar
          </button>
          <button type="submit" class="btn-primary" :disabled="salvando">
            {{ salvando ? 'Salvando...' : (veiculoEdit ? 'Salvar Alterações' : 'Cadastrar Veículo') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import ColaboradorSearchField from '@/components/ColaboradorSearchField.vue'
import { useToast } from 'vue-toastification'

const props = defineProps({
  veiculo: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'saved'])
const toast = useToast()

const salvando = ref(false)
const anoAtual = new Date().getFullYear()
const veiculoEdit = ref(props.veiculo)

const formData = ref({
  placa: '',
  tipo: '',
  marca: '',
  modelo: '',
  ano: anoAtual,
  cor: '',
  km_atual: 0,
  status: 'disponivel',
  responsavel_id: null,
  observacao: ''
})

const formatarPlaca = (e) => {
  let valor = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (valor.length > 3) {
    valor = valor.slice(0, 3) + '-' + valor.slice(3, 7)
  }
  formData.value.placa = valor
}

const onResponsavelChange = (colaborador) => {
  console.log('Responsável selecionado:', colaborador)
}

const salvar = async () => {
  salvando.value = true

  try {
    const dados = {
      placa: formData.value.placa,
      tipo: formData.value.tipo,
      marca: formData.value.marca,
      modelo: formData.value.modelo,
      ano: formData.value.ano,
      cor: formData.value.cor,
      km_atual: formData.value.km_atual,
      status: formData.value.status,
      responsavel_id: formData.value.responsavel_id,
      observacao: formData.value.observacao || null
    }

    let error

    if (veiculoEdit.value) {
      const result = await supabase
        .from('veiculos_empresa')
        .update(dados)
        .eq('id', veiculoEdit.value.id)
      error = result.error
    } else {
      const result = await supabase
        .from('veiculos_empresa')
        .insert([dados])
      error = result.error
    }

    if (error) throw error

    toast.success(veiculoEdit.value ? '✅ Veículo atualizado!' : '✅ Veículo cadastrado!')
    emit('saved')
  } catch (error) {
    console.error('Erro ao salvar veículo:', error)
    toast.error('Erro ao salvar: ' + error.message)
  } finally {
    salvando.value = false
  }
}

onMounted(() => {
  if (veiculoEdit.value) {
    Object.keys(formData.value).forEach(key => {
      if (veiculoEdit.value[key] !== undefined) {
        formData.value[key] = veiculoEdit.value[key]
      }
    })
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
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  padding: 24px;
  border-bottom: 2px solid #ecf0f1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  background: white;
  z-index: 1;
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
  line-height: 1;
  transition: color 0.2s;
}

.btn-close:hover {
  color: #e74c3c;
}

.modal-form {
  padding: 24px;
}

.form-section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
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
  margin-bottom: 16px;
}

.form-row:last-child {
  margin-bottom: 0;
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
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.form-hint {
  font-size: 12px;
  color: #7f8c8d;
  margin-top: 4px;
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 24px;
  border-top: 2px solid #ecf0f1;
  position: sticky;
  bottom: 0;
  background: white;
}

.btn-primary {
  padding: 12px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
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
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #d5dbdb;
}

@media (max-width: 768px) {
  .modal-content {
    max-width: 100%;
    max-height: 100vh;
    border-radius: 0;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>