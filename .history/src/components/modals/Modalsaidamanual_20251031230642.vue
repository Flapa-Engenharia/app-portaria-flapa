<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <div class="modal-header">
        <h2>Registrar Saída Manual</h2>
        <button @click="closeModal" class="close-btn">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-form">
        <!-- Info do Colaborador -->
        <div v-if="registro" class="colaborador-info-box">
          <div class="avatar">
            <template v-if="registro.colaborador?.foto_url">
              <img :src="registro.colaborador.foto_url" alt="Foto" />
            </template>
            <template v-else>
              {{ getInitials(registro.colaborador?.nome) }}
            </template>
          </div>
          <div class="info">
            <strong>{{ registro.colaborador?.nome }}</strong>
            <small>{{ registro.colaborador?.departamento }}</small>
          </div>
        </div>

        <!-- Info de Entrada -->
        <div class="info-entrada">
          <div class="info-item">
            <span class="label">🕐 Entrada:</span>
            <span class="value">{{ formatDateTime(registro?.entrada) }}</span>
          </div>
          <div v-if="registro?.saida_almoco" class="info-item">
            <span class="label">🍽️ Saída Almoço:</span>
            <span class="value">{{ formatTime(registro?.saida_almoco) }}</span>
          </div>
          <div v-if="registro?.retorno_almoco" class="info-item">
            <span class="label">↩️ Retorno Almoço:</span>
            <span class="value">{{ formatTime(registro?.retorno_almoco) }}</span>
          </div>
        </div>

        <!-- Tipo de Saída -->
        <div class="form-group">
          <label>Tipo de Saída *</label>
          <select v-model="tipoSaida" required class="form-control" @change="handleTipoSaidaChange">
            <option value="">Selecione o tipo</option>
            <option value="saida_almoco" :disabled="!!registro?.saida_almoco">
              🍽️ Saída para Almoço
            </option>
            <option value="retorno_almoco" :disabled="!registro?.saida_almoco || !!registro?.retorno_almoco">
              ↩️ Retorno do Almoço
            </option>
            <option value="saida_final">
              ↑ Saída Final
            </option>
          </select>
          <small v-if="registro?.saida_almoco && !registro?.retorno_almoco" class="hint warning">
            ⚠️ Este colaborador está no almoço
          </small>
        </div>

        <!-- Data e Hora -->
        <div class="form-row">
          <div class="form-group">
            <label>Data *</label>
            <input
              v-model="formData.data"
              type="date"
              required
              class="form-control"
              :max="hoje"
            />
          </div>

          <div class="form-group">
            <label>Hora *</label>
            <input
              v-model="formData.hora"
              type="time"
              required
              class="form-control"
            />
          </div>
        </div>

        <!-- Botão Usar Hora Atual -->
        <button type="button" @click="usarHoraAtual" class="btn-hora-atual">
          🕐 Usar Data/Hora Atual
        </button>

        <!-- Sugestões rápidas -->
        <div v-if="sugestoes.length > 0" class="sugestoes">
          <p class="sugestoes-label">⚡ Sugestões rápidas:</p>
          <div class="sugestoes-buttons">
            <button
              v-for="(sug, index) in sugestoes"
              :key="index"
              type="button"
              @click="aplicarSugestao(sug)"
              class="btn-sugestao"
            >
              {{ sug.label }}
            </button>
          </div>
        </div>

        <!-- Motivo -->
        <div class="form-group">
          <label>Motivo do registro manual *</label>
          <textarea
            v-model="formData.motivo"
            placeholder="Ex: Porteiro não conseguiu registrar na hora, colaborador esqueceu de registrar, etc."
            rows="3"
            required
            class="form-control"
          ></textarea>
        </div>

        <!-- Preview do que será registrado -->
        <div v-if="tipoSaida && formData.data && formData.hora" class="preview">
          <p class="preview-label">📝 Será registrado:</p>
          <div class="preview-content">
            <span class="preview-icon">{{ getIconTipo(tipoSaida) }}</span>
            <span class="preview-text">
              {{ getTipoTexto(tipoSaida) }} em 
              <strong>{{ formatarDataHoraPreview() }}</strong>
            </span>
          </div>
        </div>

        <!-- Botões -->
        <div class="modal-footer">
          <button type="button" @click="closeModal" class="btn btn-secondary">
            Cancelar
          </button>
          <button type="submit" :disabled="loading" class="btn btn-primary">
            <span v-if="loading">Registrando...</span>
            <span v-else>✓ Confirmar Registro</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { supabase } from '@/config/supabase'
import { useToast } from 'vue-toastification'

const toast = useToast()

const props = defineProps({
  isOpen: Boolean,
  registro: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'success'])

// Estados
const loading = ref(false)
const tipoSaida = ref('')

const formData = reactive({
  data: '',
  hora: '',
  motivo: ''
})

const hoje = new Date().toISOString().split('T')[0]

// Computed
const sugestoes = computed(() => {
  if (!tipoSaida.value) return []
  
  const sug = []
  const now = new Date()
  
  if (tipoSaida.value === 'saida_almoco') {
    // Sugerir horários comuns de almoço
    sug.push({ label: '11:30', data: hoje, hora: '11:30' })
    sug.push({ label: '12:00', data: hoje, hora: '12:00' })
    sug.push({ label: '12:30', data: hoje, hora: '12:30' })
  } else if (tipoSaida.value === 'retorno_almoco' && props.registro?.saida_almoco) {
    // Sugerir 1 hora depois da saída do almoço
    const saidaAlmoco = new Date(props.registro.saida_almoco)
    const retorno = new Date(saidaAlmoco.getTime() + 60 * 60 * 1000) // +1h
    sug.push({
      label: 'Mesma hora da saída',
      data: saidaAlmoco.toISOString().split('T')[0],
      hora: saidaAlmoco.toTimeString().slice(0, 5)
    })
    sug.push({
      label: '+1 hora',
      data: retorno.toISOString().split('T')[0],
      hora: retorno.toTimeString().slice(0, 5)
    })
  } else if (tipoSaida.value === 'saida_final') {
    sug.push({ label: '17:00', data: hoje, hora: '17:00' })
    sug.push({ label: '18:00', data: hoje, hora: '18:00' })
    
    // Se tiver saída de almoço, sugerir usar o mesmo horário
    if (props.registro?.saida_almoco) {
      const saidaAlmoco = new Date(props.registro.saida_almoco)
      sug.push({
        label: 'Mesma hora do almoço',
        data: saidaAlmoco.toISOString().split('T')[0],
        hora: saidaAlmoco.toTimeString().slice(0, 5)
      })
    }
  }
  
  return sug
})

// Methods
const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const usarHoraAtual = () => {
  const now = new Date()
  formData.data = now.toISOString().split('T')[0]
  formData.hora = now.toTimeString().slice(0, 5)
}

const aplicarSugestao = (sug) => {
  formData.data = sug.data
  formData.hora = sug.hora
}

const handleTipoSaidaChange = () => {
  // Limpar campos ao mudar tipo
  formData.data = ''
  formData.hora = ''
}

const getIconTipo = (tipo) => {
  const icons = {
    saida_almoco: '🍽️',
    retorno_almoco: '↩️',
    saida_final: '↑'
  }
  return icons[tipo] || '📝'
}

const getTipoTexto = (tipo) => {
  const textos = {
    saida_almoco: 'Saída para almoço',
    retorno_almoco: 'Retorno do almoço',
    saida_final: 'Saída final'
  }
  return textos[tipo] || ''
}

const formatarDataHoraPreview = () => {
  if (!formData.data || !formData.hora) return ''
  
  const [ano, mes, dia] = formData.data.split('-')
  return `${dia}/${mes}/${ano} às ${formData.hora}`
}

const getLocalTimestamp = (data, hora) => {
  return `${data} ${hora}:00`
}

const handleSubmit = async () => {
  if (!props.registro?.id) {
    toast.error('Registro não encontrado')
    return
  }

  loading.value = true

  try {
    const timestamp = getLocalTimestamp(formData.data, formData.hora)
    const updateData = {}

    // Definir qual campo atualizar baseado no tipo
    if (tipoSaida.value === 'saida_almoco') {
      updateData.saida_almoco = timestamp
    } else if (tipoSaida.value === 'retorno_almoco') {
      updateData.retorno_almoco = timestamp
    } else if (tipoSaida.value === 'saida_final') {
      updateData.saida = timestamp
    }

    // Adicionar observação sobre o registro manual
    const obsManual = `[REGISTRO MANUAL] ${getTipoTexto(tipoSaida.value)} registrado manualmente. Motivo: ${formData.motivo}`
    updateData.observacao = props.registro.observacao 
      ? `${props.registro.observacao}\n\n${obsManual}`
      : obsManual

    const { error } = await supabase
      .from('registros_portaria')
      .update(updateData)
      .eq('id', props.registro.id)

    if (error) throw error

    toast.success(`✅ ${getTipoTexto(tipoSaida.value)} registrado com sucesso!`)
    emit('success')
    closeModal()
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
    toast.error('Erro ao registrar saída manual')
  } finally {
    loading.value = false
  }
}

const closeModal = () => {
  tipoSaida.value = ''
  formData.data = ''
  formData.hora = ''
  formData.motivo = ''
  emit('close')
}

// Watchers
watch(() => props.isOpen, (isOpen) => {
  if (isOpen) {
    usarHoraAtual()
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
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 0;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 2px solid #ecf0f1;
  position: sticky;
  top: 0;
  background: white;
  z-index: 1;
}

.modal-header h2 {
  margin: 0;
  font-size: 22px;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 32px;
  cursor: pointer;
  color: #95a5a6;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.close-btn:hover {
  color: #e74c3c;
}

.modal-form {
  padding: 24px;
}

.colaborador-info-box {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
  margin-bottom: 20px;
}

.avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info strong {
  display: block;
  font-size: 18px;
  margin-bottom: 4px;
}

.info small {
  opacity: 0.9;
  font-size: 14px;
}

.info-entrada {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
}

.info-item:last-child {
  border-bottom: none;
}

.info-item .label {
  font-weight: 500;
  color: #7f8c8d;
}

.info-item .value {
  font-weight: 600;
  color: #2c3e50;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.form-control {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.form-control:focus {
  outline: none;
  border-color: #667eea;
}

textarea.form-control {
  resize: vertical;
  font-family: inherit;
}

.hint {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: #7f8c8d;
}

.hint.warning {
  color: #f39c12;
  font-weight: 500;
}

.btn-hora-atual {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 20px;
}

.btn-hora-atual:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
}

.sugestoes {
  margin-bottom: 20px;
}

.sugestoes-label {
  font-size: 13px;
  color: #7f8c8d;
  margin-bottom: 8px;
  font-weight: 500;
}

.sugestoes-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-sugestao {
  padding: 8px 16px;
  background: #ecf0f1;
  color: #2c3e50;
  border: 2px solid #d5dbdb;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-sugestao:hover {
  background: #d5dbdb;
  border-color: #bdc3c7;
}

.preview {
  background: #e8f5e9;
  border: 2px solid #4caf50;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.preview-label {
  font-size: 12px;
  color: #2e7d32;
  font-weight: 600;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.preview-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.preview-icon {
  font-size: 24px;
}

.preview-text {
  color: #1b5e20;
  font-size: 15px;
  font-weight: 500;
}

.preview-text strong {
  color: #1b5e20;
  font-weight: 700;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary {
  background-color: #ecf0f1;
  color: #2c3e50;
}

.btn-secondary:hover {
  background-color: #d5dbdb;
}

.btn-primary {
  background-color: #4CAF50;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #45a049;
  transform: translateY(-2px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .colaborador-info-box {
    flex-direction: column;
    text-align: center;
  }
}
</style>