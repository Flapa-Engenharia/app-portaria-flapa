<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content modal-relatorio">
      <div class="modal-header">
        <h2>📊 Gerar Relatório de Visitantes</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <div class="modal-body">
        <div class="form-section">
          <h3>📅 Período</h3>
          <div class="form-row">
            <div class="form-group">
              <label>Data Inicial</label>
              <input v-model="filtros.dataInicio" type="date" class="form-input" />
            </div>
            <div class="form-group">
              <label>Data Final</label>
              <input v-model="filtros.dataFim" type="date" class="form-input" />
            </div>
          </div>
        </div>

        <div class="form-section">
          <h3>🔍 Filtros</h3>
          
          <div class="form-group">
            <label>Tipo de Visitante</label>
            <select v-model="filtros.tipo" class="form-input">
              <option value="">Todos</option>
              <option value="Visitante">Visitante</option>
              <option value="Fornecedor">Fornecedor</option>
              <option value="Terceiro">Terceiro</option>
            </select>
          </div>

          <div class="form-group">
            <label>Status</label>
            <select v-model="filtros.status" class="form-input">
              <option value="">Todos</option>
              <option value="agendado">Agendado</option>
              <option value="presente">Presente</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </div>

          <div class="form-group">
            <label>
              <input type="checkbox" v-model="filtros.incluirVeiculos" />
              Incluir dados de veículos
            </label>
          </div>
        </div>

        <button @click="buscarDados" class="btn-buscar" :disabled="carregando">
          {{ carregando ? 'Buscando...' : '🔍 Buscar Dados' }}
        </button>

        <div v-if="dados.length > 0" class="preview-section">
          <div class="preview-header">
            <h3>📋 Preview dos Dados</h3>
            <span class="badge-count">{{ dados.length }} registros encontrados</span>
          </div>

          <div class="preview-table">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Nome</th>
                  <th>Empresa</th>
                  <th>Responsável</th>
                  <th>Entrada</th>
                  <th>Saída</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in dados.slice(0, 5)" :key="item.id">
                  <td>{{ item.tipo }}</td>
                  <td>{{ item.nome }}</td>
                  <td>{{ item.empresa || '-' }}</td>
                  <td>{{ item.responsavel?.nome || '-' }}</td>
                  <td>{{ formatarData(item.entrada) }}</td>
                  <td>{{ formatarData(item.saida) }}</td>
                  <td>
                    <span :class="['status-badge', getStatusClass(item)]">
                      {{ getStatusText(item) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="dados.length > 5" class="mais-registros">
              + {{ dados.length - 5 }} registros não exibidos
            </p>
          </div>

          <div class="action-buttons">
            <button @click="gerarPDF" class="btn-pdf" :disabled="gerando">
              {{ gerando ? 'Gerando...' : '📄 Gerar PDF' }}
            </button>
            <button @click="gerarExcel" class="btn-excel" :disabled="gerando">
              {{ gerando ? 'Gerando...' : '📊 Gerar Excel' }}
            </button>
          </div>
        </div>

        <div v-else-if="buscaRealizada" class="empty-state">
          <div class="empty-icon">📭</div>
          <p>Nenhum registro encontrado com os filtros selecionados</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { supabase } from '@/config/supabase'
import { useToast } from 'vue-toastification'
import { gerarPDFVisitantes } from '@/utils/gerarPDF'
import { gerarExcelVisitantes } from '@/utils/gerarExcel'

const emit = defineEmits(['close'])
const toast = useToast()

const carregando = ref(false)
const gerando = ref(false)
const buscaRealizada = ref(false)
const dados = ref([])

const hoje = new Date()
const primeiroDiaMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1)

const filtros = ref({
  dataInicio: primeiroDiaMes.toISOString().split('T')[0],
  dataFim: hoje.toISOString().split('T')[0],
  tipo: '',
  status: '',
  incluirVeiculos: true
})

const buscarDados = async () => {
  carregando.value = true
  buscaRealizada.value = true
  
  try {
    let query = supabase
      .from('visitantes')
      .select('*, responsavel:colaboradores(nome)')
      .gte('criado_em', `${filtros.value.dataInicio} 00:00:00`)
      .lte('criado_em', `${filtros.value.dataFim} 23:59:59`)
      .order('criado_em', { ascending: false })

    if (filtros.value.tipo) {
      query = query.eq('tipo', filtros.value.tipo)
    }

    const { data, error } = await query

    if (error) throw error

    let resultado = data || []

    if (filtros.value.status) {
      resultado = resultado.filter(item => {
        if (filtros.value.status === 'agendado') return item.agendamento && !item.entrada
        if (filtros.value.status === 'presente') return item.entrada && !item.saida
        if (filtros.value.status === 'finalizado') return item.saida
        return true
      })
    }

    dados.value = resultado
    toast.success(`✅ ${resultado.length} registros encontrados`)
  } catch (error) {
    console.error('Erro ao buscar dados:', error)
    toast.error('Erro ao buscar dados')
  } finally {
    carregando.value = false
  }
}

const gerarPDF = async () => {
  gerando.value = true
  try {
    await gerarPDFVisitantes(dados.value, filtros.value)
    toast.success('✅ PDF gerado com sucesso!')
  } catch (error) {
    console.error('Erro ao gerar PDF:', error)
    toast.error('Erro ao gerar PDF')
  } finally {
    gerando.value = false
  }
}

const gerarExcel = async () => {
  gerando.value = true
  try {
    await gerarExcelVisitantes(dados.value, filtros.value)
    toast.success('✅ Excel gerado com sucesso!')
  } catch (error) {
    console.error('Erro ao gerar Excel:', error)
    toast.error('Erro ao gerar Excel')
  } finally {
    gerando.value = false
  }
}

const formatarData = (data) => {
  if (!data) return '-'
  return new Date(data).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getStatusClass = (item) => {
  if (item.saida) return 'finalizado'
  if (item.entrada) return 'presente'
  return 'agendado'
}

const getStatusText = (item) => {
  if (item.saida) return 'Finalizado'
  if (item.entrada) return 'Presente'
  return 'Agendado'
}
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
}

.btn-close:hover {
  color: #e74c3c;
}

.modal-body {
  padding: 24px;
}

.form-section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 20px;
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

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.form-input {
  width: 100%;
  padding: 12px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #f39c12;
}

.btn-buscar {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 24px;
}

.btn-buscar:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(243, 156, 18, 0.4);
}

.btn-buscar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.preview-section {
  background: white;
  border: 2px solid #ecf0f1;
  border-radius: 12px;
  padding: 20px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.preview-header h3 {
  margin: 0;
  font-size: 18px;
  color: #2c3e50;
}

.badge-count {
  background: #f39c12;
  color: white;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.preview-table {
  overflow-x: auto;
  margin-bottom: 20px;
}

.preview-table table {
  width: 100%;
  border-collapse: collapse;
}

.preview-table th {
  background: #f8f9fa;
  padding: 12px;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  color: #2c3e50;
  border-bottom: 2px solid #ecf0f1;
}

.preview-table td {
  padding: 12px;
  border-bottom: 1px solid #ecf0f1;
  font-size: 13px;
  color: #2c3e50;
}

.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.agendado {
  background: #e3f2fd;
  color: #1976d2;
}

.status-badge.presente {
  background: #d4edda;
  color: #155724;
}

.status-badge.finalizado {
  background: #f8f9fa;
  color: #7f8c8d;
}

.mais-registros {
  text-align: center;
  color: #7f8c8d;
  font-size: 13px;
  margin: 12px 0 0 0;
}

.action-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.btn-pdf,
.btn-excel {
  padding: 14px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-pdf {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
  color: white;
}

.btn-pdf:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(231, 76, 60, 0.4);
}

.btn-excel {
  background: linear-gradient(135deg, #27ae60 0%, #229954 100%);
  color: white;
}

.btn-excel:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(39, 174, 96, 0.4);
}

.btn-pdf:disabled,
.btn-excel:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    grid-template-columns: 1fr;
  }

  .preview-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
}
</style>