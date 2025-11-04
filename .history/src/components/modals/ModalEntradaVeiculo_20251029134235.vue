<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2>⬅️ Registrar Entrada de Veículo</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <form @submit.prevent="registrar" class="modal-form">
        <!-- Informações da Saída (readonly) -->
        <div class="info-section">
          <h3 class="info-title">📋 Informações da Saída</h3>
          
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Veículo</div>
              <div class="info-value">
                <strong>{{ saida.veiculo?.placa }}</strong> - 
                {{ saida.veiculo?.marca }} {{ saida.veiculo?.modelo }}
              </div>
            </div>

            <div class="info-item">
              <div class="info-label">Colaborador</div>
              <div class="info-value">{{ saida.colaborador?.nome }}</div>
            </div>

            <div class="info-item">
              <div class="info-label">Destino</div>
              <div class="info-value">{{ saida.destino }}</div>
            </div>

            <div class="info-item">
              <div class="info-label">Saída</div>
              <div class="info-value">{{ formatDataHora(saida.data_saida) }}</div>
            </div>

            <div class="info-item">
              <div class="info-label">KM Saída</div>
              <div class="info-value">{{ formatNumber(saida.km_saida) }} km</div>
            </div>

            <div class="info-item">
              <div class="info-label">Combustível Saída</div>
              <div class="info-value">{{ saida.combustivel_saida }}</div>
            </div>
          </div>

          <!-- Tempo de Uso Atual -->
          <div class="tempo-uso">
            <div class="tempo-icon">⏱️</div>
            <div>
              <div class="tempo-label">Tempo de Uso</div>
              <div class="tempo-value">{{ calcularTempoUso() }}</div>
            </div>
          </div>
        </div>

        <!-- Data/Hora e KM de Entrada -->
        <div class="form-section">
          <h3 class="section-title">📍 Entrada</h3>
          
          <div class="form-row">
            <div class="form-group">
              <label>Data/Hora Entrada *</label>
              <input
                v-model="formData.data_entrada"
                type="datetime-local"
                required
                class="form-input"
              />
              <small class="form-hint">Ajuste se necessário</small>
            </div>

            <div class="form-group">
              <label>KM de Entrada *</label>
              <input
                v-model.number="formData.km_entrada"
                type="number"
                required
                :min="saida.km_saida"
                :placeholder="saida.km_saida"
                class="form-input"
                @input="calcularKMRodados"
              />
              <small class="form-hint">Conforme hodômetro</small>
            </div>
          </div>

          <!-- KM Rodados (calculado) -->
          <div v-if="kmRodados > 0" class="resultado-destaque">
            <div class="resultado-icon">📏</div>
            <div>
              <div class="resultado-label">KM Rodados</div>
              <div class="resultado-value">{{ formatNumber(kmRodados) }} km</div>
            </div>
          </div>
        </div>

        <!-- Checklist de Entrada -->
        <div class="form-section checklist">
          <h3 class="section-title">✅ Checklist de Entrada</h3>
          
          <div class="form-group">
            <label>Nível de Combustível *</label>
            <select v-model="formData.combustivel_entrada" required class="form-input">
              <option value="">Selecione...</option>
              <option value="Vazio">⚫ Vazio (Reserva)</option>
              <option value="1/4">🔴 1/4</option>
              <option value="1/2">🟡 1/2</option>
              <option value="3/4">🟢 3/4</option>
              <option value="Cheio">✅ Cheio</option>
            </select>
          </div>

          <div class="checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="formData.veiculo_limpo_entrada" />
              <span>🧼 Veículo retornou limpo</span>
            </label>

            <label class="checkbox-label">
              <input type="checkbox" v-model="formData.precisa_limpeza" />
              <span>⚠️ Precisa de limpeza</span>
            </label>

            <label class="checkbox-label">
              <input type="checkbox" v-model="formData.precisa_manutencao" />
              <span>🔧 Precisa de manutenção</span>
            </label>
          </div>
        </div>

        <!-- Avarias -->
        <div class="form-group">
          <label>Avarias Encontradas</label>
          <textarea
            v-model="formData.avarias"
            rows="3"
            placeholder="Descreva qualquer avaria, arranhão, amassado ou problema encontrado..."
            class="form-input"
          ></textarea>
        </div>

        <!-- Foto do Hodômetro -->
        <div class="form-section">
          <h3 class="section-title">📸 Foto do Hodômetro (Entrada)</h3>
          
          <div class="upload-area">
            <input
              type="file"
              ref="fileInput"
              accept="image/*"
              @change="handleFileUpload"
              style="display: none"
            />
            
            <button
              type="button"
              @click="$refs.fileInput.click()"
              class="btn-upload"
              :disabled="uploading"
            >
              {{ uploading ? '📤 Enviando...' : '📷 Tirar/Escolher Foto' }}
            </button>

            <div v-if="formData.foto_hodometro_entrada" class="preview-image">
              <img :src="formData.foto_hodometro_entrada" alt="Hodômetro Entrada" />
              <button type="button" @click="removerFoto" class="btn-remove">×</button>
            </div>

            <small class="form-hint">Foto do hodômetro mostrando a quilometragem de entrada</small>
          </div>
        </div>

        <!-- Observações -->
        <div class="form-group">
          <label>Observações de Entrada</label>
          <textarea
            v-model="formData.observacao_entrada"
            rows="3"
            placeholder="Observações adicionais sobre a entrada..."
            class="form-input"
          ></textarea>
        </div>

        <!-- Portaria -->
        <div class="form-group">
          <label>Portaria</label>
          <select v-model="formData.portaria_entrada" class="form-input">
            <option value="Portaria Principal">🏢 Portaria Principal</option>
            <option value="Portaria Manutenção">🔧 Portaria Manutenção</option>
            <option value="Portaria Secundária">🚪 Portaria Secundária</option>
          </select>
        </div>

        <!-- Resumo antes de salvar -->
        <div class="resumo-box">
          <h4>📊 Resumo da Viagem</h4>
          <div class="resumo-grid">
            <div class="resumo-item">
              <span class="resumo-label">KM Rodados:</span>
              <span class="resumo-value">{{ formatNumber(kmRodados) }} km</span>
            </div>
            <div class="resumo-item">
              <span class="resumo-label">Tempo de Uso:</span>
              <span class="resumo-value">{{ calcularTempoUso() }}</span>
            </div>
            <div class="resumo-item">
              <span class="resumo-label">Combustível:</span>
              <span class="resumo-value">{{ saida.combustivel_saida }} → {{ formData.combustivel_entrada || '?' }}</span>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button type="button" @click="$emit('close')" class="btn-secondary">
            Cancelar
          </button>
          <button type="submit" class="btn-primary" :disabled="salvando || uploading">
            {{ salvando ? 'Registrando...' : '✅ Registrar Entrada' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import { useToast } from 'vue-toastification'

const props = defineProps({
  saida: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'saved'])
const toast = useToast()

const salvando = ref(false)
const uploading = ref(false)
const fileInput = ref(null)
const saida = ref(props.saida)

const formData = ref({
  data_entrada: new Date().toISOString().slice(0, 16),
  km_entrada: props.saida.km_saida,
  combustivel_entrada: '',
  veiculo_limpo_entrada: true,
  precisa_limpeza: false,
  precisa_manutencao: false,
  avarias: '',
  foto_hodometro_entrada: null,
  observacao_entrada: '',
  portaria_entrada: 'Portaria Principal'
})

const kmRodados = computed(() => {
  if (!formData.value.km_entrada) return 0
  return formData.value.km_entrada - saida.value.km_saida
})

const calcularKMRodados = () => {
  // Forçar recompute
  formData.value.km_entrada = Number(formData.value.km_entrada)
}

const calcularTempoUso = () => {
  const saidaDate = new Date(saida.value.data_saida)
  const entradaDate = formData.value.data_entrada 
    ? new Date(formData.value.data_entrada)
    : new Date()
  
  const diffMs = entradaDate - saidaDate
  const diffMins = Math.floor(diffMs / 60000)
  const horas = Math.floor(diffMins / 60)
  const minutos = diffMins % 60
  
  if (horas > 24) {
    const dias = Math.floor(horas / 24)
    const horasRestantes = horas % 24
    return `${dias}d ${horasRestantes}h ${minutos}min`
  }
  
  return horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`
}

const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    toast.error('Por favor, selecione uma imagem')
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    toast.error('Imagem muito grande. Máximo 5MB')
    return
  }

  uploading.value = true

  try {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
    const filePath = `veiculos/hodometros/${fileName}`

    const { data, error } = await supabase.storage
      .from('uploads')
      .upload(filePath, file)

    if (error) throw error

    const { data: { publicUrl } } = supabase.storage
      .from('uploads')
      .getPublicUrl(filePath)

    formData.value.foto_hodometro_entrada = publicUrl
    toast.success('✅ Foto enviada!')
  } catch (error) {
    console.error('Erro no upload:', error)
    toast.error('Erro ao enviar foto: ' + error.message)
  } finally {
    uploading.value = false
  }
}

const removerFoto = () => {
  formData.value.foto_hodometro_entrada = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const formatDataHora = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatNumber = (num) => {
  if (!num && num !== 0) return '-'
  return new Intl.NumberFormat('pt-BR').format(num)
}

const registrar = async () => {
  // Validações
  if (formData.value.km_entrada < saida.value.km_saida) {
    toast.error('KM de entrada não pode ser menor que KM de saída!')
    return
  }

  salvando.value = true

  try {
    const [datePart, timePart] = formData.value.data_entrada.split('T')
    const timestampPostgres = `${datePart} ${timePart}:00`

    const dados = {
      data_entrada: timestampPostgres,
      km_entrada: formData.value.km_entrada,
      combustivel_entrada: formData.value.combustivel_entrada,
      veiculo_limpo_entrada: formData.value.veiculo_limpo_entrada,
      precisa_limpeza: formData.value.precisa_limpeza,
      precisa_manutencao: formData.value.precisa_manutencao,
      avarias: formData.value.avarias || null,
      foto_hodometro_entrada: formData.value.foto_hodometro_entrada,
      observacao_entrada: formData.value.observacao_entrada || null,
      portaria_entrada: formData.value.portaria_entrada
    }

    const { error } = await supabase
      .from('veiculos_saidas')
      .update(dados)
      .eq('id', saida.value.id)

    if (error) throw error

    toast.success('✅ Entrada registrada com sucesso!')
    emit('saved')
  } catch (error) {
    console.error('Erro ao registrar entrada:', error)
    toast.error('Erro ao registrar: ' + error.message)
  } finally {
    salvando.value = false
  }
}

onMounted(() => {
  console.log('Saída:', saida.value)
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
  max-width: 700px;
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

.info-section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  border-left: 4px solid #3498db;
}

.info-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: #7f8c8d;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-value {
  font-size: 14px;
  color: #2c3e50;
  font-weight: 500;
}

.tempo-uso {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff3cd;
  padding: 16px;
  border-radius: 8px;
  margin-top: 16px;
}

.tempo-icon {
  font-size: 32px;
}

.tempo-label {
  font-size: 12px;
  color: #856404;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.tempo-value {
  font-size: 20px;
  color: #856404;
  font-weight: 700;
}

.form-section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
}

.form-section.checklist {
  background: #e8f5e9;
  border: 2px solid #4caf50;
}

.section-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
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
  margin-bottom: 16px;
}

.form-group:last-child {
  margin-bottom: 0;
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
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

.resultado-destaque {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #e3f2fd;
  padding: 16px;
  border-radius: 8px;
  margin-top: 16px;
}

.resultado-icon {
  font-size: 32px;
}

.resultado-label {
  font-size: 12px;
  color: #1976d2;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.resultado-value {
  font-size: 20px;
  color: #1976d2;
  font-weight: 700;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 12px;
  background: white;
  border-radius: 8px;
  transition: background 0.2s;
}

.checkbox-label:hover {
  background: #f8f9fa;
}

.checkbox-label input[type="checkbox"] {
  width: 20px;
  height: 20px;
  cursor: pointer;
}

.checkbox-label span {
  font-size: 14px;
  color: #2c3e50;
}

.upload-area {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.btn-upload {
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-upload:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-upload:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.preview-image {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
}

.preview-image img {
  width: 100%;
  height: auto;
  display: block;
}

.btn-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  background: rgba(231, 76, 60, 0.9);
  color: white;
  border: none;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.btn-remove:hover {
  background: #c0392b;
  transform: scale(1.1);
}

.resumo-box {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  border-radius: 12px;
  color: white;
  margin-bottom: 20px;
}

.resumo-box h4 {
  margin: 0 0 16px 0;
  font-size: 16px;
}

.resumo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.resumo-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resumo-label {
  font-size: 12px;
  opacity: 0.9;
}

.resumo-value {
  font-size: 16px;
  font-weight: 700;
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
  background: linear-gradient(135deg, #27ae60 0%, #229954 100%);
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
  box-shadow: 0 4px 12px rgba(39, 174, 96, 0.4);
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

  .form-row,
  .info-grid,
  .resumo-grid {
    grid-template-columns: 1fr;
  }
}
</style>