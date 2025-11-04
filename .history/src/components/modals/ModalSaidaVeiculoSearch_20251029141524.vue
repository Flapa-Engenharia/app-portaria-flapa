<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2>🚗 Registrar Saída de Veículo</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <form @submit.prevent="registrar" class="modal-form">
        
        <!-- PASSO 1: SELECIONAR VEÍCULO -->
        <div v-if="!veiculoSelecionado" class="selecao-veiculo-section">
          <h3 class="section-title">🔍 Selecione o Veículo</h3>
          
          <div class="search-box">
            <input
              v-model="searchTerm"
              type="text"
              placeholder="🔍 Buscar por placa, modelo ou marca..."
              class="search-input"
              autofocus
            />
          </div>

          <div v-if="loading" class="loading-search">
            <div class="spinner-small"></div>
            <p>Carregando veículos...</p>
          </div>

          <div v-else-if="veiculosFiltrados.length === 0" class="empty-search">
            <div class="empty-icon">🚗</div>
            <p v-if="searchTerm">Nenhum veículo encontrado para "{{ searchTerm }}"</p>
            <p v-else>Nenhum veículo disponível</p>
          </div>

          <div v-else class="veiculos-list">
            <div
              v-for="veiculo in veiculosFiltrados"
              :key="veiculo.id"
              class="veiculo-item"
              @click="selecionarVeiculo(veiculo)"
            >
              <div class="veiculo-item-header">
                <div class="placa-badge">{{ veiculo.placa }}</div>
                <div class="status-badge disponivel">✅ Disponível</div>
              </div>
              
              <div class="veiculo-item-info">
                <div class="info-principal">
                  <strong>{{ veiculo.marca }} {{ veiculo.modelo }}</strong>
                  <span class="tipo-badge">{{ veiculo.tipo }}</span>
                </div>
                
                <div class="info-secundaria">
                  <span>🎨 {{ veiculo.cor }}</span>
                  <span>📅 {{ veiculo.ano }}</span>
                  <span>📏 {{ formatNumber(veiculo.km_atual) }} km</span>
                </div>

                <div v-if="veiculo.responsavel" class="info-responsavel">
                  <span class="label">👤 Responsável:</span>
                  <span>{{ veiculo.responsavel.nome }}</span>
                </div>
              </div>

              <div class="veiculo-item-action">
                <span class="action-hint">Clique para selecionar →</span>
              </div>
            </div>
          </div>
        </div>

        <!-- PASSO 2: VEÍCULO SELECIONADO - PREENCHER DADOS -->
        <div v-else>
          <!-- Card do Veículo Selecionado -->
          <div class="veiculo-selecionado-card">
            <div class="card-icon">🚗</div>
            <div class="card-content">
              <div class="card-label">Veículo Selecionado</div>
              <div class="card-placa">{{ veiculoSelecionado.placa }}</div>
              <div class="card-modelo">
                {{ veiculoSelecionado.marca }} {{ veiculoSelecionado.modelo }}
              </div>
              <div class="card-meta">
                <span>{{ veiculoSelecionado.tipo }}</span> • 
                <span>{{ veiculoSelecionado.cor }}</span> • 
                <span>{{ veiculoSelecionado.ano }}</span>
              </div>
              <div class="card-km">
                KM Atual: {{ formatNumber(veiculoSelecionado.km_atual) }} km
              </div>
            </div>
            <button type="button" @click="trocarVeiculo" class="btn-trocar">
              🔄 Trocar
            </button>
          </div>

          <!-- Colaborador -->
          <div class="form-section">
            <h3 class="section-title">👤 Quem está levando o veículo?</h3>
            
            <ColaboradorSearchField
              v-model="formData.colaborador_id"
              label="Colaborador"
              :required="true"
              :show-preview="true"
              :show-empresa="false"
              :show-filial="false"
              :show-matricula="false"
              :show-situacao="false"
              @change="onColaboradorChange"
            />
          </div>

          <!-- Data/Hora e KM de Saída -->
          <div class="form-section">
            <h3 class="section-title">📍 Informações de Saída</h3>
            
            <div class="form-row">
              <div class="form-group">
                <label>Data/Hora Saída *</label>
                <input
                  v-model="formData.data_saida"
                  type="datetime-local"
                  required
                  class="form-input"
                />
                <small class="form-hint">Ajuste se necessário</small>
              </div>

              <div class="form-group">
                <label>KM de Saída *</label>
                <input
                  v-model.number="formData.km_saida"
                  type="number"
                  required
                  min="0"
                  class="form-input"
                />
                <small class="form-hint">Conforme hodômetro</small>
              </div>
            </div>
          </div>

          <!-- Destino -->
          <div class="form-section">
            <h3 class="section-title">🎯 Para onde vai?</h3>
            
            <div class="form-group">
              <label>Destino *</label>
              <input
                v-model="formData.destino"
                type="text"
                required
                placeholder="Ex: Cliente em Belo Horizonte"
                class="form-input"
              />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Motivo</label>
                <input
                  v-model="formData.motivo"
                  type="text"
                  placeholder="Ex: Reunião, Entrega, Manutenção"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Previsão de Retorno</label>
                <input
                  v-model="formData.previsao_retorno"
                  type="datetime-local"
                  class="form-input"
                />
              </div>
            </div>
          </div>

          <!-- Checklist -->
          <div class="form-section checklist">
            <h3 class="section-title">✅ Checklist de Saída</h3>
            
            <div class="form-group">
              <label>Nível de Combustível *</label>
              <select v-model="formData.combustivel_saida" required class="form-input">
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
                <input type="checkbox" v-model="formData.pressao_pneus_ok" />
                <span>✅ Pressão dos pneus OK</span>
              </label>

              <label class="checkbox-label">
                <input type="checkbox" v-model="formData.veiculo_limpo_saida" />
                <span>🧼 Veículo limpo</span>
              </label>
            </div>
          </div>

          <!-- Foto do Hodômetro -->
          <div class="form-section">
            <h3 class="section-title">📸 Foto do Hodômetro</h3>
            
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

              <div v-if="formData.foto_hodometro_saida" class="preview-image">
                <img :src="formData.foto_hodometro_saida" alt="Hodômetro" />
                <button type="button" @click="removerFoto" class="btn-remove">×</button>
              </div>

              <small class="form-hint">Foto do hodômetro mostrando a quilometragem</small>
            </div>
          </div>

          <!-- Observações -->
          <div class="form-group">
            <label>Observações</label>
            <textarea
              v-model="formData.observacao_saida"
              rows="3"
              placeholder="Observações adicionais sobre a saída..."
              class="form-input"
            ></textarea>
          </div>

          <!-- Portaria -->
          <div class="form-group">
            <label>Portaria</label>
            <select v-model="formData.portaria_saida" class="form-input">
              <option value="Portaria Principal">🏢 Portaria Principal</option>
              <option value="Portaria Manutenção">🔧 Portaria Manutenção</option>
              <option value="Portaria Secundária">🚪 Portaria Secundária</option>
            </select>
          </div>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button type="button" @click="$emit('close')" class="btn-secondary">
            Cancelar
          </button>
          <button 
            v-if="veiculoSelecionado"
            type="submit" 
            class="btn-primary" 
            :disabled="salvando || uploading"
          >
            {{ salvando ? 'Registrando...' : '✅ Registrar Saída' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import ColaboradorSearchField from '@/components/ColaboradorSearchField.vue'
import { useToast } from 'vue-toastification'

const emit = defineEmits(['close', 'saved'])
const toast = useToast()

const loading = ref(true)
const salvando = ref(false)
const uploading = ref(false)
const fileInput = ref(null)

const searchTerm = ref('')
const veiculos = ref([])
const veiculoSelecionado = ref(null)

const formData = ref({
  veiculo_id: null,
  colaborador_id: null,
  data_saida: new Date().toISOString().slice(0, 16),
  km_saida: 0,
  combustivel_saida: '',
  pressao_pneus_ok: true,
  veiculo_limpo_saida: true,
  foto_hodometro_saida: null,
  destino: '',
  motivo: '',
  previsao_retorno: null,
  observacao_saida: '',
  portaria_saida: 'Portaria Principal'
})

// Computed: Filtrar veículos disponíveis
const veiculosFiltrados = computed(() => {
  let result = veiculos.value.filter(v => v.status === 'disponivel')
  
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.placa?.toLowerCase().includes(term) ||
      v.modelo?.toLowerCase().includes(term) ||
      v.marca?.toLowerCase().includes(term) ||
      v.tipo?.toLowerCase().includes(term) ||
      v.cor?.toLowerCase().includes(term)
    )
  }
  
  return result
})

// Carregar veículos disponíveis
const loadVeiculos = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('veiculos_empresa')
      .select('*, responsavel:colaboradores(nome, departamento)')
      .eq('ativo', true)
      .eq('status', 'disponivel')
      .order('placa')

    if (error) throw error
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
    toast.error('Erro ao carregar veículos')
  } finally {
    loading.value = false
  }
}

// Selecionar veículo
const selecionarVeiculo = (veiculo) => {
  veiculoSelecionado.value = veiculo
  formData.value.veiculo_id = veiculo.id
  formData.value.km_saida = veiculo.km_atual
}

// Trocar veículo
const trocarVeiculo = () => {
  veiculoSelecionado.value = null
  formData.value.veiculo_id = null
  searchTerm.value = ''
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

    formData.value.foto_hodometro_saida = publicUrl
    toast.success('✅ Foto enviada!')
  } catch (error) {
    console.error('Erro no upload:', error)
    toast.error('Erro ao enviar foto: ' + error.message)
  } finally {
    uploading.value = false
  }
}

const removerFoto = () => {
  formData.value.foto_hodometro_saida = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const onColaboradorChange = (colaborador) => {
  console.log('Colaborador selecionado:', colaborador)
}

const formatNumber = (num) => {
  if (!num && num !== 0) return '-'
  return new Intl.NumberFormat('pt-BR').format(num)
}

const registrar = async () => {
  salvando.value = true

  try {
    const [datePart, timePart] = formData.value.data_saida.split('T')
    const timestampPostgres = `${datePart} ${timePart}:00`

    const dados = {
      veiculo_id: formData.value.veiculo_id,
      colaborador_id: formData.value.colaborador_id,
      data_saida: timestampPostgres,
      km_saida: formData.value.km_saida,
      combustivel_saida: formData.value.combustivel_saida,
      pressao_pneus_ok: formData.value.pressao_pneus_ok,
      veiculo_limpo_saida: formData.value.veiculo_limpo_saida,
      foto_hodometro_saida: formData.value.foto_hodometro_saida,
      destino: formData.value.destino,
      motivo: formData.value.motivo || null,
      previsao_retorno: formData.value.previsao_retorno 
        ? formData.value.previsao_retorno.split('T').join(' ') + ':00'
        : null,
      observacao_saida: formData.value.observacao_saida || null,
      portaria_saida: formData.value.portaria_saida,
      status: 'em_uso'
    }

    const { error } = await supabase
      .from('veiculos_saidas')
      .insert([dados])

    if (error) throw error

    toast.success('✅ Saída registrada com sucesso!')
    emit('saved')
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
    toast.error('Erro ao registrar: ' + error.message)
  } finally {
    salvando.value = false
  }
}

onMounted(() => {
  loadVeiculos()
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
  max-width: 900px;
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

/* Seleção de Veículo */
.selecao-veiculo-section {
  min-height: 400px;
}

.search-box {
  margin-bottom: 20px;
}

.search-input {
  width: 100%;
  padding: 16px;
  border: 2px solid #ecf0f1;
  border-radius: 12px;
  font-size: 16px;
  transition: border-color 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.loading-search,
.empty-search {
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
}

.spinner-small {
  width: 40px;
  height: 40px;
  border: 4px solid #ecf0f1;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.veiculos-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 500px;
  overflow-y: auto;
}

.veiculo-item {
  background: white;
  border: 2px solid #ecf0f1;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;
}

.veiculo-item:hover {
  border-color: #667eea;
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
}

.veiculo-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.placa-badge {
  font-size: 20px;
  font-weight: 700;
  color: #2c3e50;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.disponivel {
  background: #d4edda;
  color: #155724;
}

.veiculo-item-info {
  margin-bottom: 12px;
}

.info-principal {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.info-principal strong {
  font-size: 16px;
  color: #2c3e50;
}

.tipo-badge {
  padding: 4px 8px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.info-secundaria {
  display: flex;
  gap: 16px;
  font-size: 14px;
  color: #7f8c8d;
  margin-bottom: 8px;
}

.info-responsavel {
  font-size: 13px;
  color: #7f8c8d;
}

.info-responsavel .label {
  margin-right: 4px;
}

.veiculo-item-action {
  text-align: right;
}

.action-hint {
  font-size: 13px;
  color: #667eea;
  font-weight: 600;
}

/* Veículo Selecionado */
.veiculo-selecionado-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
  color: white;
  position: relative;
}

.card-icon {
  font-size: 56px;
}

.card-content {
  flex: 1;
}

.card-label {
  font-size: 12px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.card-placa {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 4px;
}

.card-modelo {
  font-size: 18px;
  margin-bottom: 8px;
}

.card-meta {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.card-km {
  font-size: 14px;
  opacity: 0.9;
}

.btn-trocar {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 2px solid white;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-trocar:hover {
  background: white;
  color: #667eea;
}

/* Restante dos estilos (igual ao modal anterior) */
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

  .form-row {
    grid-template-columns: 1fr;
  }

  .info-secundaria {
    flex-direction: column;
    gap: 4px;
  }
}
</style>