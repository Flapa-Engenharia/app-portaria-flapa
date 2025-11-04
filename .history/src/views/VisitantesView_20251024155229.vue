<template>
  <AppLayout>
    <div class="visitantes-view">
      <div class="header">
        <h1>Controle de Visitantes</h1>
        <button @click="showModalNovo = true" class="btn-primary">
          ➕ Novo Visitante
        </button>
      </div>

      <!-- Filtros -->
      <div class="filters">
        <input
          v-model="searchTerm"
          type="text"
          placeholder="Buscar visitante..."
          class="search-input"
        />
        <select v-model="filtroTipo" class="filter-select">
          <option value="">Todos os Tipos</option>
          <option value="Visitante">Visitante</option>
          <option value="Fornecedor">Fornecedor</option>
          <option value="Terceiro">Terceiro</option>
        </select>
        <select v-model="filtroStatus" class="filter-select">
          <option value="todos">Todos</option>
          <option value="presentes">Presentes</option>
          <option value="saida">Com Saída</option>
        </select>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card">
          <span class="stat-value">{{ visitantesPresentes }}</span>
          <span class="stat-label">Visitantes Presentes</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">{{ totalHoje }}</span>
          <span class="stat-label">Visitantes Hoje</span>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando...</div>

      <!-- Lista -->
      <div v-else class="visitantes-grid">
        <div v-for="visitante in visitantesFiltrados" :key="visitante.id" class="visitante-card">
          <div class="card-header">
            <div class="avatar">
              {{ getInitials(visitante.nome) }}
            </div>
            <span :class="['badge', visitante.tipo?.toLowerCase()]">
              {{ visitante.tipo }}
            </span>
          </div>

          <div class="card-body">
            <h3>{{ visitante.nome }}</h3>
            
            <div class="info-row">
              <span class="label">CPF:</span>
              <span>{{ formatCPF(visitante.cpf) || '-' }}</span>
            </div>

            <div class="info-row">
              <span class="label">Empresa:</span>
              <span>{{ visitante.empresa || '-' }}</span>
            </div>

            <div class="info-row">
              <span class="label">Responsável:</span>
              <span>{{ visitante.responsavel?.nome || '-' }}</span>
            </div>

            <div class="info-row">
              <span class="label">Entrada:</span>
              <span>{{ formatDataHora(visitante.entrada) }}</span>
            </div>

            <div class="info-row">
              <span class="label">Saída:</span>
              <span v-if="visitante.saida">{{ formatDataHora(visitante.saida) }}</span>
              <span v-else class="badge-presente">Presente</span>
            </div>
          </div>
          <div class="info-row" v-if="visitante.saida">
  <span class="label">Tempo:</span>
  <span>{{ calcularTempo(visitante.entrada, visitante.saida) }}</span>
</div>

          <div class="info-row">
  <span class="label">Veículo:</span>
  <span>{{ visitante.tipo_veiculo || '-' }} {{ visitante.modelo_veiculo || '' }} ({{ visitante.placa_veiculo || '-' }})</span>
</div>


          <div v-if="!visitante.saida" class="card-actions">
            <button @click="registrarSaida(visitante.id)" class="btn-saida">
              ↑ Registrar Saída
            </button>
          </div>
        </div>

        <div v-if="visitantesFiltrados.length === 0" class="empty">
          Nenhum visitante encontrado
        </div>
      </div>

      <!-- Modal Novo Visitante -->
      <div v-if="showModalNovo" class="modal-overlay" @click.self="showModalNovo = false">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Novo Visitante</h2>
            <button @click="showModalNovo = false" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarVisitante" class="modal-form">
            <div class="form-group">
              <label>Tipo *</label>
              <select v-model="formData.tipo" required class="form-input">
                <option value="Visitante">Visitante</option>
                <option value="Fornecedor">Fornecedor</option>
                <option value="Terceiro">Terceiro</option>
              </select>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Nome Completo *</label>
                <input v-model="formData.nome" type="text" required class="form-input" />
              </div>

              <div class="form-group">
                <label>CPF</label>
                <input v-model="formData.cpf" type="text" placeholder="000.000.000-00" class="form-input" />
              </div>
            </div>

            <div class="form-group">
              <label>Empresa</label>
              <input v-model="formData.empresa" type="text" class="form-input" />
            </div>
            <!-- Campo: Responsável -->
            <!-- Responsável pela visita -->
<div class="form-group">
  <label>Responsável da Empresa *</label>
  <div class="search-field">
    <input
      v-model="searchResponsavel"
      type="text"
      placeholder="Buscar colaborador responsável..."
      class="form-input"
      @input="buscarResponsaveis"
      @focus="showResponsaveisList = true"
      :disabled="!!formVisitante.responsavel_id"
    />

    <!-- Dropdown com fotos -->
    <div
      v-if="showResponsaveisList && responsaveisFiltrados.length > 0"
      class="dropdown-list"
    >
      <div
        v-for="colab in responsaveisFiltrados"
        :key="colab.id"
        @click="selecionarResponsavel(colab)"
        class="dropdown-item"
      >
        <div class="dropdown-avatar">
          <template v-if="colab.foto_url">
            <img :src="colab.foto_url" alt="Foto" />
          </template>
          <template v-else>
            <span>{{ getInitials(colab.nome) }}</span>
          </template>
        </div>
        <div class="dropdown-info">
          <strong>{{ colab.nome }}</strong>
          <small>{{ colab.departamento }}</small>
        </div>
      </div>
    </div>

    <!-- Se já selecionado -->
    <div
      v-if="formVisitante.responsavel_id && responsavelSelecionado"
      class="selected-item"
    >
      <strong>✓ {{ responsavelSelecionado.nome }}</strong>
      <button type="button" @click="limparResponsavel" class="btn-remove">
        ×
      </button>
    </div>
  </div>
</div>



            <div class="form-row">
              <div class="form-group">
                <label>Data/Hora Entrada *</label>
                <input v-model="formData.entrada" type="datetime-local" required class="form-input" />
              </div>

              <div class="form-group">
                <label>Necessita Desembarque?</label>
                <select v-model="formData.necessidade_desembarque" class="form-input">
                  <option :value="false">Não</option>
                  <option :value="true">Sim</option>
                </select>
              </div>
            </div>
            <!-- Veículo -->
<div class="form-row">
  <div class="form-group">
    <label>Tipo de Veículo</label>
    <select v-model="formData.tipo_veiculo" class="form-input">
      <option value="">Selecionar...</option>
      <option value="Carro">Carro</option>
      <option value="Moto">Moto</option>
      <option value="Caminhão">Caminhão</option>
      <option value="Van">Van</option>
    </select>
  </div>

  <div class="form-group">
    <label>Modelo</label>
    <input v-model="formData.modelo_veiculo" type="text" class="form-input" />
  </div>

  <div class="form-group">
    <label>Placa</label>
    <input v-model="formData.placa_veiculo" type="text" class="form-input" />
  </div>
</div>


            <div class="form-group">
              <label>Observações</label>
              <textarea v-model="formData.observacao" rows="3" class="form-input"></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" @click="showModalNovo = false" class="btn-secondary">
                Cancelar
              </button>
              <button type="submit" class="btn-primary" :disabled="salvando">
                {{ salvando ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import ColaboradorSearch from '@/components/ColaboradorSearch.vue'  
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import { useToast } from 'vue-toastification'

// 🔔 TOAST
const toast = useToast()

const visitantes = ref([])
const colaboradores = ref([])
const loading = ref(true)
const salvando = ref(false)
const searchTerm = ref('')
const filtroTipo = ref('')
const filtroStatus = ref('todos')
const showModalNovo = ref(false)


const formData = ref({
  tipo: 'Visitante',
  nome: '',
  cpf: '',
  empresa: '',
  responsavel_id: '',
  entrada: new Date().toISOString().slice(0, 16),
  necessidade_desembarque: false,
  observacao: '',
  tipo_veiculo: '',
  modelo_veiculo: '',
  placa_veiculo: ''
})

const responsavelQuery = ref('')
const listaResponsaveis = ref([])
const showResponsaveisList = ref(false)
const responsaveis = ref([])
const responsavelSelecionado = ref(null)
const searchResponsavel = ref('')

const formVisitante = ref({
  // ...outros campos
  responsavel_id: null,
})

const buscarResponsaveis = () => {
  if (searchResponsavel.value.length === 0) {
    showResponsaveisList.value = false
  } else {
    showResponsaveisList.value = true
  }
}

const responsaveisFiltrados = computed(() => {
  const q = searchResponsavel.value.toLowerCase()
  return responsaveis.value
    .filter(r =>
      r.nome?.toLowerCase().includes(q) ||
      r.matricula?.toLowerCase().includes(q)
    )
    .slice(0, 10)
})

const selecionarResponsavel = (colab) => {
  responsavelSelecionado.value = colab
  formVisitante.value.responsavel_id = colab.id
  searchResponsavel.value = colab.nome
  showResponsaveisList.value = false
}

const limparResponsavel = () => {
  responsavelSelecionado.value = null
  formVisitante.value.responsavel_id = null
  searchResponsavel.value = ''
}




// 🔊 SOM DE NOTIFICAÇÃO
const playNotificationSound = () => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = 800
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  } catch (error) {
    console.log('Erro ao tocar som:', error)
  }
}

const visitantesPresentes = computed(() => {
  return visitantes.value.filter(v => !v.saida).length
})

const totalHoje = computed(() => {
  const hoje = new Date().toDateString()
  return visitantes.value.filter(v => {
    const entrada = new Date(v.entrada).toDateString()
    return entrada === hoje
  }).length
})

const visitantesFiltrados = computed(() => {
  let result = [...visitantes.value]

  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.nome?.toLowerCase().includes(term) ||
      v.empresa?.toLowerCase().includes(term) ||
      v.cpf?.includes(term)
    )
  }

  if (filtroTipo.value) {
    result = result.filter(v => v.tipo === filtroTipo.value)
  }

  if (filtroStatus.value === 'presentes') {
    result = result.filter(v => !v.saida)
  } else if (filtroStatus.value === 'saida') {
    result = result.filter(v => v.saida)
  }

  return result.sort((a, b) => new Date(b.entrada) - new Date(a.entrada))
})

const loadVisitantes = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('visitantes')
      .select('*, responsavel:colaboradores(nome)')
      .order('entrada', { ascending: false })

    if (error) throw error
    visitantes.value = data || []
  } catch (error) {
    console.error('Erro ao carregar visitantes:', error)
    toast.error('Erro ao carregar visitantes')
  } finally {
    loading.value = false
  }
}


const loadColaboradores = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, departamento, empresa, funcao, filial')
      .order('nome', { ascending: true})

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
    toast.error('Erro ao carregar colaboradores')
  }
}


const salvarVisitante = async () => {
  salvando.value = true

  try {
    const { error } = await supabase
      .from('visitantes')
      .insert([{
        ...formData.value,
        criado_por: 'Sistema'
      }])

    if (error) throw error

    toast.success('✅ Visitante registrado com sucesso!')
    showModalNovo.value = false
    resetForm()
    await loadVisitantes()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    toast.error('Erro ao salvar visitante: ' + error.message)
  } finally {
    salvando.value = false
  }
}

const registrarSaida = async (id) => {
  if (!confirm('Confirma o registro de saída?')) return

  try {
    const { error } = await supabase
      .from('visitantes')
      .update({ saida: new Date().toISOString() })
      .eq('id', id)

    if (error) throw error

    toast.success('✅ Saída registrada!')
    await loadVisitantes()
  } catch (error) {
    console.error('Erro ao registrar saída:', error)
    toast.error('Erro ao registrar saída')
  }
}

const resetForm = () => {
  formData.value = {
    tipo: 'Visitante',
    nome: '',
    cpf: '',
    empresa: '',
    responsavel_id: null,
    responsavel_nome: '',
    entrada: new Date().toISOString().slice(0, 16),
    necessidade_desembarque: false,
    observacao: ''
  }
}

const calcularTempo = (entradaStr, saidaStr) => {
  if (!entradaStr) return '-'
  const entrada = new Date(entradaStr)
  const saida = saidaStr ? new Date(saidaStr) : new Date()
  const diffMs = saida - entrada
  const diffMin = Math.floor(diffMs / 60000)
  const horas = Math.floor(diffMin / 60)
  const minutos = diffMin % 60
  return horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`
}


const getInitials = (nome) => {
  if (!nome) return '?'
  const parts = nome.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const formatDataHora = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('pt-BR')
}

const formatCPF = (cpf) => {
  if (!cpf) return ''
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

const fetchResponsaveis = async () => {
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .order('nome')

    if (error) throw error
    responsaveis.value = data || []
  } catch (error) {
    console.error('Erro ao buscar responsáveis:', error)
  }
}

onMounted(() => {
  loadVisitantes()
  loadColaboradores()
})
</script>

<style scoped>
.visitantes-view {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 250px;
}

.search-input:focus {
  outline: none;
  border-color: #f39c12;
}

.filter-select {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 180px;
}

.filter-select:focus {
  outline: none;
  border-color: #f39c12;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: transform 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.stat-value {
  font-size: 36px;
  font-weight: 700;
  color: #2c3e50;
}

.stat-label {
  font-size: 14px;
  color: #7f8c8d;
}

.visitantes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.visitante-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.visitante-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.card-header {
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: white;
  color: #f39c12;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 600;
  border: 3px solid rgba(255,255,255,0.3);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.badge.visitante { background: #3498db; }
.badge.fornecedor { background: #9b59b6; }
.badge.terceiro { background: #e74c3c; }

.card-body {
  padding: 20px;
}

.card-body h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 16px 0;
  font-weight: 600;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  color: #7f8c8d;
  font-weight: 500;
}

.badge-presente {
  color: #2ecc71;
  font-weight: 600;
}

.card-actions {
  padding: 16px;
  border-top: 1px solid #ecf0f1;
}

.btn-saida {
  width: 100%;
  padding: 12px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-saida:hover {
  background: #c0392b;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(231, 76, 60, 0.3);
}

.btn-primary {
  padding: 12px 24px;
  background: #f39c12;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.btn-primary:hover:not(:disabled) {
  background: #e67e22;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(243, 156, 18, 0.3);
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
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background: #d5dbdb;
}

.loading,
.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
  grid-column: 1 / -1;
}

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
  padding: 32px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 32px;
  cursor: pointer;
  color: #7f8c8d;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #2c3e50;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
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
}

.form-input:focus {
  outline: none;
  border-color: #f39c12;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .visitantes-view {
    padding: 16px;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .filters {
    flex-direction: column;
  }

  .search-input,
  .filter-select {
    width: 100%;
    min-width: auto;
  }

  .visitantes-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .search-field { position: relative; }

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

.btn-remove {
  background: #e74c3c;
  color: white;
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
}

}
</style>