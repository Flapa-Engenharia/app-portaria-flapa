<template>
  <div class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>📊 Exportar Relatório</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <div class="modal-body">
        <!-- Período -->
        <div class="form-section">
          <h3>📅 Período</h3>
          <div class="form-row">
            <div class="form-group">
              <label>Data Início</label>
              <input
                v-model="filtros.dataInicio"
                type="date"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label>Data Fim</label>
              <input
                v-model="filtros.dataFim"
                type="date"
                class="form-input"
              />
            </div>
          </div>
          <div class="quick-filters">
            <button @click="setHoje" class="btn-quick">Hoje</button>
            <button @click="setOntem" class="btn-quick">Ontem</button>
            <button @click="setUltimos7Dias" class="btn-quick">Últimos 7 dias</button>
            <button @click="setEsteMes" class="btn-quick">Este mês</button>
          </div>
        </div>

        <!-- Filtros -->
        <div class="form-section">
          <h3>🔍 Filtros</h3>
          
          <div class="form-group">
            <label>🏢 Portaria</label>
            <div class="radio-group">
              <label class="radio-label">
                <input
                  v-model="filtros.portaria"
                  type="radio"
                  value=""
                  class="radio-input"
                />
                <span>Todas</span>
              </label>
              <label class="radio-label">
                <input
                  v-model="filtros.portaria"
                  type="radio"
                  value="Administrativo"
                  class="radio-input"
                />
                <span>Administrativo</span>
              </label>
              <label class="radio-label">
                <input
                  v-model="filtros.portaria"
                  type="radio"
                  value="Manutenção"
                  class="radio-input"
                />
                <span>Manutenção</span>
              </label>
            </div>
          </div>

          <div class="form-group">
            <label>📋 Status</label>
            <select v-model="filtros.status" class="form-input">
              <option value="">Todos</option>
              <option value="presente">Apenas Presentes</option>
              <option value="saiu">Apenas com Saída</option>
            </select>
          </div>
        </div>

        <!-- Opções de Conteúdo -->
        <div class="form-section">
          <h3>📄 Incluir no Relatório</h3>
          <div class="checkbox-group">
            <label class="checkbox-label">
              <input
                v-model="opcoes.incluirDadosColaborador"
                type="checkbox"
                class="checkbox-input"
              />
              <span>Dados do Colaborador (nome, departamento, empresa)</span>
            </label>
            <label class="checkbox-label">
              <input
                v-model="opcoes.incluirDadosVeiculo"
                type="checkbox"
                class="checkbox-input"
              />
              <span>Dados do Veículo (tipo, modelo, placa)</span>
            </label>
            <label class="checkbox-label">
              <input
                v-model="opcoes.incluirTempo"
                type="checkbox"
                class="checkbox-input"
              />
              <span>Tempo de Permanência</span>
            </label>
            <label class="checkbox-label">
              <input
                v-model="opcoes.incluirObservacoes"
                type="checkbox"
                class="checkbox-input"
              />
              <span>Observações</span>
            </label>
            <label class="checkbox-label">
              <input
                v-model="opcoes.incluirResumo"
                type="checkbox"
                class="checkbox-input"
              />
              <span>Resumo Estatístico</span>
            </label>
          </div>
        </div>

        <!-- Preview de Dados -->
        <div v-if="previewDados.length > 0" class="preview-section">
          <h3>👁️ Preview</h3>
          <div class="preview-stats">
            <div class="stat-item">
              <span class="stat-label">Total de Registros:</span>
              <span class="stat-value">{{ previewDados.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Presentes:</span>
              <span class="stat-value">{{ contarPresentes }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Com Saída:</span>
              <span class="stat-value">{{ contarComSaida }}</span>
            </div>
          </div>
        </div>

        <!-- Botões de Exportação -->
        <div class="export-buttons">
          <button
            @click="gerarPDF"
            :disabled="gerando || previewDados.length === 0"
            class="btn-export pdf"
          >
            <span v-if="!gerando">📄 Gerar PDF</span>
            <span v-else>⏳ Gerando...</span>
          </button>
          <button
            @click="gerarExcel"
            :disabled="gerando || previewDados.length === 0"
            class="btn-export excel"
          >
            <span v-if="!gerando">📊 Gerar Excel</span>
            <span v-else>⏳ Gerando...</span>
          </button>
        </div>

        <div v-if="previewDados.length === 0" class="no-data-message">
          ⚠️ Nenhum registro encontrado para o período selecionado
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { gerarRelatorioPDF } from '@/utils/gerarPDF'
import { gerarRelatorioExcel } from '@/utils/gerarExcel'
import { supabase } from '@/config/supabase'
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns'

const emit = defineEmits(['close'])

// Estado
const gerando = ref(false)
const previewDados = ref([])

// Filtros
const filtros = ref({
  dataInicio: format(new Date(), 'yyyy-MM-dd'),
  dataFim: format(new Date(), 'yyyy-MM-dd'),
  portaria: '',
  status: ''
})

// Opções de conteúdo
const opcoes = ref({
  incluirDadosColaborador: true,
  incluirDadosVeiculo: true,
  incluirTempo: true,
  incluirObservacoes: true,
  incluirResumo: true
})

// Computed
const contarPresentes = computed(() => {
  return previewDados.value.filter(r => !r.saida).length
})

const contarComSaida = computed(() => {
  return previewDados.value.filter(r => r.saida).length
})

// Métodos de Filtro Rápido
function setHoje() {
  const hoje = format(new Date(), 'yyyy-MM-dd')
  filtros.value.dataInicio = hoje
  filtros.value.dataFim = hoje
}

function setOntem() {
  const ontem = format(subDays(new Date(), 1), 'yyyy-MM-dd')
  filtros.value.dataInicio = ontem
  filtros.value.dataFim = ontem
}

function setUltimos7Dias() {
  filtros.value.dataInicio = format(subDays(new Date(), 6), 'yyyy-MM-dd')
  filtros.value.dataFim = format(new Date(), 'yyyy-MM-dd')
}

function setEsteMes() {
  filtros.value.dataInicio = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  filtros.value.dataFim = format(endOfMonth(new Date()), 'yyyy-MM-dd')
}

// Carregar dados para preview
async function carregarPreview() {
  try {
    let query = supabase
      .from('registros_portaria')
      .select(`
        *,
        colaborador:colaboradores(*),
        veiculo:veiculos_colaboradores(*)
      `)
      .gte('entrada', `${filtros.value.dataInicio}T00:00:00`)
      .lte('entrada', `${filtros.value.dataFim}T23:59:59`)
      .order('entrada', { ascending: false })

    // Filtro de portaria
    if (filtros.value.portaria) {
      query = query.eq('portaria', filtros.value.portaria)
    }

    const { data, error } = await query

    if (error) throw error

    // Filtro de status (aplicado no frontend)
    let dadosFiltrados = data || []
    if (filtros.value.status === 'presente') {
      dadosFiltrados = dadosFiltrados.filter(r => !r.saida)
    } else if (filtros.value.status === 'saiu') {
      dadosFiltrados = dadosFiltrados.filter(r => r.saida)
    }

    previewDados.value = dadosFiltrados
  } catch (error) {
    console.error('Erro ao carregar preview:', error)
    alert('Erro ao carregar dados do relatório')
  }
}

// Gerar PDF
async function gerarPDF() {
  gerando.value = true
  try {
    await gerarRelatorioPDF(previewDados.value, filtros.value, opcoes.value)
  } catch (error) {
    console.error('Erro ao gerar PDF:', error)
    alert('Erro ao gerar PDF. Verifique o console.')
  } finally {
    gerando.value = false
  }
}

// Gerar Excel
async function gerarExcel() {
  gerando.value = true
  try {
    await gerarRelatorioExcel(previewDados.value, filtros.value, opcoes.value)
  } catch (error) {
    console.error('Erro ao gerar Excel:', error)
    alert('Erro ao gerar Excel. Verifique o console.')
  } finally {
    gerando.value = false
  }
}

// Watch para atualizar preview quando filtros mudarem
watch(
  () => [filtros.value.dataInicio, filtros.value.dataFim, filtros.value.portaria, filtros.value.status],
  () => {
    carregarPreview()
  }
)

// Carregar preview inicial
onMounted(() => {
  carregarPreview()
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
  border-radius: 16px 16px 0 0;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 8px;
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

.modal-body {
  padding: 24px;
}

.form-section {
  margin-bottom: 24px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 12px;
}

.form-section h3 {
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
  margin-bottom: 16px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group label {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-input {
  width: 100%;
  padding: 10px 14px;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.quick-filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.btn-quick {
  padding: 8px 16px;
  background: white;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: #2c3e50;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-quick:hover {
  background: #667eea;
  border-color: #667eea;
  color: white;
}

.radio-group {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 10px 16px;
  background: white;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  transition: all 0.2s;
}

.radio-label:hover {
  border-color: #667eea;
}

.radio-input {
  width: 18px;
  height: 18px;
  cursor: pointer;
  accent-color: #667eea;
}

.radio-label span {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 12px;
  background: white;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  transition: all 0.2s;
}

.checkbox-label:hover {
  background: #f0f7ff;
  border-color: #667eea;
}

.checkbox-input {
  width: 20px;
  height: 20px;
  cursor: pointer;
  accent-color: #667eea;
}

.checkbox-label span {
  font-size: 14px;
  color: #2c3e50;
}

.preview-section {
  margin-bottom: 24px;
  padding: 20px;
  background: #e8f5e9;
  border-radius: 12px;
  border: 2px solid #4caf50;
}

.preview-section h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.preview-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: white;
  border-radius: 8px;
}

.stat-label {
  font-size: 12px;
  color: #7f8c8d;
  font-weight: 500;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #2c3e50;
}

.export-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 24px;
}

.btn-export {
  padding: 14px 20px;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-export:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-export.pdf {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
  color: white;
}

.btn-export.pdf:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(231, 76, 60, 0.4);
}

.btn-export.excel {
  background: linear-gradient(135deg, #27ae60 0%, #229954 100%);
  color: white;
}

.btn-export.excel:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(39, 174, 96, 0.4);
}

.no-data-message {
  text-align: center;
  padding: 20px;
  background: #fff3cd;
  border: 2px solid #ffc107;
  border-radius: 8px;
  color: #856404;
  font-weight: 500;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .modal-content {
    max-width: 100%;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .radio-group {
    flex-direction: column;
  }

  .export-buttons {
    grid-template-columns: 1fr;
  }

  .quick-filters {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
</style>