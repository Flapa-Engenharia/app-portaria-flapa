<template>
  <div class="colaborador-search-field">
    <!-- 📸 PREVIEW DO COLABORADOR SELECIONADO -->
    <div v-if="modelValue && colaboradorSelecionado && showPreview" class="colaborador-preview">
      <div class="foto-container">
        <template v-if="colaboradorSelecionado.foto_url">
          <img
            :src="colaboradorSelecionado.foto_url"
            alt="Foto do colaborador"
            class="foto-colaborador"
          />
        </template>
        <template v-else>
          <div class="foto-placeholder">
            {{ getInitials(colaboradorSelecionado.nome) }}
          </div>
        </template>
      </div>
      <div class="colaborador-details">
        <h3>{{ colaboradorSelecionado.nome }}</h3>
        <div class="info-row">
          <span class="info-label">📋 Departamento:</span>
          <span class="info-text">{{ colaboradorSelecionado.departamento || '-' }}</span>
        </div>
        <div class="info-row" v-if="showEmpresa">
          <span class="info-label">🏢 Empresa:</span>
          <span class="info-text">{{ colaboradorSelecionado.empresa || '-' }}</span>
        </div>
        <div class="info-row" v-if="showFilial">
          <span class="info-label">📍 Filial:</span>
          <span class="info-text">{{ colaboradorSelecionado.filial || '-' }}</span>
        </div>
        <div class="info-row" v-if="showMatricula">
          <span class="info-label">🔢 Matrícula:</span>
          <span class="info-text">{{ colaboradorSelecionado.matricula || '-' }}</span>
        </div>
        <div class="info-row" v-if="showSituacao">
          <span class="info-label">✅ Situação:</span>
          <span :class="['status-badge-small', colaboradorSelecionado.situacao?.toLowerCase()]">
            {{ colaboradorSelecionado.situacao || 'Ativo' }}
          </span>
        </div>
        <!-- ✅ MOSTRAR VEÍCULOS NO PREVIEW -->
        <div v-if="loadVehicles && colaboradorSelecionado.veiculos && colaboradorSelecionado.veiculos.length > 0" class="info-row">
          <span class="info-label">🚗 Veículos:</span>
          <div class="vehicle-list">
            <span v-for="veiculo in colaboradorSelecionado.veiculos" :key="veiculo.id" class="vehicle-tag">
              {{ veiculo.placa }} - {{ veiculo.tipo }} {{ veiculo.modelo }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- CAMPO DE BUSCA -->
    <div class="form-group">
      <label v-if="label">{{ label }} <span v-if="required" class="required">*</span></label>
      <div class="search-field">
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="placeholder"
          class="form-input"
          @input="handleInput"
          @focus="handleFocus"
          :disabled="disabled || !!modelValue"
          :required="required"
        />
        
        <!-- DROPDOWN COM RESULTADOS -->
        <div v-if="showDropdown && filteredColaboradores.length > 0" class="dropdown-list">
          <div
            v-for="colab in filteredColaboradores"
            :key="colab.id"
            @click="selectColaborador(colab)"
            class="dropdown-item"
          >
            <!-- Mini foto no dropdown -->
            <div class="dropdown-avatar">
              <template v-if="colab.foto_url">
                <img
                  :src="colab.foto_url"
                  alt="Foto do colaborador"
                />
              </template>
              <template v-else>
                <span>{{ getInitials(colab.nome) }}</span>
              </template>
            </div>
            <div class="dropdown-info">
              <strong>{{ colab.nome }}</strong>
              <small>{{ colab.departamento }}</small>
              
              <!-- ✅ MOSTRAR VEÍCULOS NO DROPDOWN (SE loadVehicles = true) -->
              <div v-if="loadVehicles && colab.veiculos && colab.veiculos.length > 0" class="vehicle-tags">
                <span v-for="veiculo in colab.veiculos" :key="veiculo.id" class="vehicle-tag-mini">
                  🚗 {{ veiculo.placa }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- ITEM SELECIONADO (versão compacta sem preview) -->
        <div v-if="modelValue && colaboradorSelecionado && !showPreview" class="selected-item">
          <strong>✓ {{ colaboradorSelecionado.nome }}</strong>
          <button type="button" @click="clearSelection" class="btn-remove">×</button>
        </div>

        <!-- BOTÃO LIMPAR (quando tem preview) -->
        <button 
          v-if="modelValue && showPreview" 
          type="button" 
          @click="clearSelection" 
          class="btn-clear-preview"
        >
          Alterar Colaborador
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { supabase } from '@/config/supabase'

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String, null],
    default: null
  },
  label: {
    type: String,
    default: 'Colaborador'
  },
  placeholder: {
    type: String,
    default: 'Digite para buscar...'
  },
  required: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  showPreview: {
    type: Boolean,
    default: true
  },
  showEmpresa: {
    type: Boolean,
    default: true
  },
  showFilial: {
    type: Boolean,
    default: true
  },
  showMatricula: {
    type: Boolean,
    default: true
  },
  showSituacao: {
    type: Boolean,
    default: true
  },
  filter: {
    type: Function,
    default: null
  },
  // ✅ NOVA PROP: Controla se carrega veículos
  loadVehicles: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Data
const searchQuery = ref('')
const showDropdown = ref(false)
const colaboradores = ref([])
const colaboradorSelecionado = ref(null)

// ✅ FUNÇÃO PARA NORMALIZAR TEXTO (remove hífen, acentos, etc)
const normalizeText = (text) => {
  if (!text) return ''
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-z0-9]/g, '') // Remove caracteres especiais (hífen, espaço, etc)
}

// Computed
const filteredColaboradores = computed(() => {
  if (!searchQuery.value) return colaboradores.value.slice(0, 10)
  
  const query = searchQuery.value.toLowerCase()
  
  let filtered = colaboradores.value.filter(c => {
    // Buscar no nome
    const nomeMatch = c.nome?.toLowerCase().includes(query)
    
    // Buscar na matrícula
    const matriculaMatch = c.matricula?.toLowerCase().includes(query)
    
    // Buscar no departamento
    const departamentoMatch = c.departamento?.toLowerCase().includes(query)
    
    // ✅ SE loadVehicles = true, busca também por placa e modelo
    if (props.loadVehicles) {
      const term = normalizeText(query)
      
      const placaMatch = c.veiculos?.some(veiculo => 
        normalizeText(veiculo.placa).includes(term)
      )
      
      const modeloMatch = c.veiculos?.some(veiculo => 
        normalizeText(veiculo.modelo).includes(term)
      )
      
      const marcaMatch = c.veiculos?.some(veiculo => 
        normalizeText(veiculo.marca).includes(term)
      )
      
      return nomeMatch || matriculaMatch || departamentoMatch || placaMatch || modeloMatch || marcaMatch
    }
    
    return nomeMatch || matriculaMatch || departamentoMatch
  })
  
  // Aplicar filtro customizado se fornecido
  if (props.filter) {
    filtered = filtered.filter(props.filter)
  }
  
  return filtered.slice(0, 10)
})

// Methods
const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

// ✅ ATUALIZADO: Carregar colaboradores COM OU SEM VEÍCULOS
const fetchColaboradores = async () => {
  try {
    // ✅ Se loadVehicles = true, busca os veículos junto
    const selectFields = props.loadVehicles 
      ? `
          *,
          veiculos:veiculos_colaboradores(
            id,
            tipo,
            modelo,
            cor,
            placa,
            marca
          )
        `
      : '*'
    
    const { data, error } = await supabase
      .from('colaboradores')
      .select(selectFields)
      .eq('filial', 'MATRIZ')
      .eq('situacao', 'Ativo')
      .order('nome')

    if (error) throw error
    colaboradores.value = data || []
    
    if (props.loadVehicles) {
      console.log('✅ Colaboradores carregados (com veículos):', data?.length)
      console.log('🚗 Com veículos:', data?.filter(c => c.veiculos?.length > 0).length)
    } else {
      console.log('✅ Colaboradores carregados (sem veículos):', data?.length)
    }
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
  }
}

const loadColaboradorSelecionado = async () => {
  if (!props.modelValue) {
    colaboradorSelecionado.value = null
    return
  }

  try {
    // ✅ Se loadVehicles = true, busca os veículos junto
    const selectFields = props.loadVehicles 
      ? `
          *,
          veiculos:veiculos_colaboradores(
            id,
            tipo,
            modelo,
            cor,
            placa,
            marca
          )
        `
      : '*'
    
    const { data, error } = await supabase
      .from('colaboradores')
      .select(selectFields)
      .eq('id', props.modelValue)
      .single()

    if (error) throw error
    colaboradorSelecionado.value = data
    searchQuery.value = data.nome
  } catch (error) {
    console.error('Erro ao carregar colaborador:', error)
  }
}

const handleInput = () => {
  if (searchQuery.value.length === 0) {
    showDropdown.value = false
  } else {
    showDropdown.value = true
  }
}

const handleFocus = () => {
  if (searchQuery.value.length > 0) {
    showDropdown.value = true
  }
}

const selectColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  searchQuery.value = colab.nome
  showDropdown.value = false
  
  emit('update:modelValue', colab.id)
  emit('change', colab)
}

const clearSelection = () => {
  colaboradorSelecionado.value = null
  searchQuery.value = ''
  showDropdown.value = false
  
  emit('update:modelValue', null)
  emit('change', null)
}

// Watchers
watch(() => props.modelValue, () => {
  loadColaboradorSelecionado()
}, { immediate: true })

// Lifecycle
fetchColaboradores()

// Fechar dropdown ao clicar fora
const handleClickOutside = (event) => {
  const element = event.target.closest('.colaborador-search-field')
  if (!element) {
    showDropdown.value = false
  }
}

// Adicionar listener
if (typeof window !== 'undefined') {
  window.addEventListener('click', handleClickOutside)
}
</script>

<style scoped>
.colaborador-search-field {
  width: 100%;
}

/* 📸 PREVIEW DO COLABORADOR COM FOTO */
.colaborador-preview {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  margin-bottom: 24px;
  color: white;
}

.foto-container {
  flex-shrink: 0;
}

.foto-colaborador {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.foto-placeholder {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 700;
  color: white;
  border: 4px solid white;
}

.colaborador-details {
  flex: 1;
}

.colaborador-details h3 {
  margin: 0 0 12px 0;
  font-size: 24px;
  color: white;
  font-weight: 700;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  font-weight: 600;
  opacity: 0.9;
  min-width: 120px;
}

.info-text {
  opacity: 0.95;
  font-weight: 500;
}

.vehicle-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.vehicle-tag {
  font-size: 12px;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  display: inline-block;
  font-weight: 500;
}

.status-badge-small {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  display: inline-block;
}

.status-badge-small.ativo {
  background: rgba(46, 204, 113, 0.9);
  color: white;
}

.status-badge-small.inativo {
  background: rgba(231, 76, 60, 0.9);
  color: white;
}

/* CAMPO DE BUSCA */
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

.required {
  color: #e74c3c;
}

.search-field {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.form-input:disabled {
  background: #f8f9fa;
  cursor: not-allowed;
}

/* DROPDOWN */
.dropdown-list {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 2px solid #ecf0f1;
  border-top: none;
  border-radius: 0 0 8px 8px;
  max-height: 300px;
  overflow-y: auto;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #ecf0f1;
}

.dropdown-item:hover {
  background: #f8f9fa;
}

.dropdown-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
  overflow: hidden;
}

.dropdown-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dropdown-info {
  flex: 1;
}

.dropdown-info strong {
  display: block;
  color: #2c3e50;
  font-size: 14px;
}

.dropdown-info small {
  color: #7f8c8d;
  font-size: 12px;
}

/* ✅ TAGS DE VEÍCULOS NO DROPDOWN */
.vehicle-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 4px;
}

.vehicle-tag-mini {
  font-size: 10px;
  padding: 2px 6px;
  background: #e8f5e9;
  color: #2e7d32;
  border-radius: 8px;
  font-weight: 500;
}

/* ITEM SELECIONADO (versão compacta) */
.selected-item {
  margin-top: 12px;
  padding: 12px;
  background: #f0f7ff;
  border: 2px solid #667eea;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.selected-item strong {
  color: #2c3e50;
}

.btn-remove {
  background: #e74c3c;
  color: white;
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  line-height: 1;
}

.btn-remove:hover {
  background: #c0392b;
}

/* BOTÃO LIMPAR PREVIEW */
.btn-clear-preview {
  margin-top: 12px;
  width: 100%;
  padding: 10px;
  background: #ecf0f1;
  color: #2c3e50;
  border: 2px solid #bdc3c7;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-clear-preview:hover {
  background: #bdc3c7;
}

@media (max-width: 768px) {
  .colaborador-preview {
    flex-direction: column;
    text-align: center;
  }

  .colaborador-details h3 {
    font-size: 20px;
  }

  .foto-colaborador,
  .foto-placeholder {
    width: 80px;
    height: 80px;
    font-size: 28px;
  }
}
</style>