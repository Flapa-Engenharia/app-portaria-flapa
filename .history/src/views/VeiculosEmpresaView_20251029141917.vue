<template>
  <AppLayout>
    <div class="veiculos-view">
      <div class="header">
        <h1>🚗 Controle de Veículos</h1>
        <div class="header-buttons">
          <button @click="showModalRelatorio = true" class="btn-secondary">
            📊 Relatórios
          </button>
          <button @click="showModalSaidaS = true" class="btn-primary">
            🚗 Registrar Saída
          </button>
        </div>
      </div>

      <!-- Dashboard -->
      <div class="stats">
        <div class="stat-card disponivel">
          <div class="stat-icon">✅</div>
          <div class="stat-content">
            <h3>{{ veiculosDisponiveis }}</h3>
            <p>Disponíveis</p>
          </div>
        </div>
        <div class="stat-card em-uso">
          <div class="stat-icon">🚗</div>
          <div class="stat-content">
            <h3>{{ veiculosEmUso }}</h3>
            <p>Em Uso</p>
          </div>
        </div>
        <div class="stat-card manutencao">
          <div class="stat-icon">🔧</div>
          <div class="stat-content">
            <h3>{{ veiculosManutencao }}</h3>
            <p>Em Manutenção</p>
          </div>
        </div>
        <div class="stat-card total">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ veiculosTotal }}</h3>
            <p>Total de Veículos</p>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="controls">
        <div class="tabs">
          <button
            :class="['tab', { active: abaAtiva === 'em-uso' }]"
            @click="abaAtiva = 'em-uso'"
          >
            🚗 Em Uso ({{ saidasEmUso.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'disponiveis' }]"
            @click="abaAtiva = 'disponiveis'"
          >
            ✅ Disponíveis ({{ veiculosDisponiveisList.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'historico' }]"
            @click="abaAtiva = 'historico'"
          >
            📋 Histórico
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'frota' }]"
            @click="abaAtiva = 'frota'"
          >
            🚙 Frota Completa
          </button>
        </div>

        <!-- Filtros -->
        <div class="filters">
          <input
            v-model="searchTerm"
            type="text"
            placeholder="Buscar por placa, modelo ou colaborador..."
            class="search-input"
          />
          <select v-model="filtroTipo" class="filter-select">
            <option value="">Todos os Tipos</option>
            <option value="Carro">Carro</option>
            <option value="Van">Van</option>
            <option value="Caminhonete">Caminhonete</option>
            <option value="Moto">Moto</option>
          </select>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>Carregando...</p>
      </div>

      <!-- ABA: VEÍCULOS EM USO -->
      <div v-else-if="abaAtiva === 'em-uso'" class="content-section">
        <div v-if="saidasEmUso.length === 0" class="empty">
          <div class="empty-icon">🚗</div>
          <p>Nenhum veículo em uso no momento</p>
        </div>

        <div v-else class="veiculos-grid">
          <div v-for="saida in saidasEmUso" :key="saida.id" class="veiculo-card em-uso">
            <div class="card-status em-uso">🚗 EM USO</div>
            
            <div class="card-header">
              <div class="veiculo-info">
                <div class="placa">{{ saida.veiculo?.placa }}</div>
                <div class="modelo">{{ saida.veiculo?.marca }} {{ saida.veiculo?.modelo }}</div>
                <span class="badge-tipo">{{ saida.veiculo?.tipo }}</span>
              </div>
            </div>

            <div class="card-body">
              <div class="info-section">
                <h4>👤 Colaborador</h4>
                <div class="colaborador-info">
                  <div v-if="saida.colaborador?.foto_url" class="avatar">
                    <img :src="saida.colaborador.foto_url" :alt="saida.colaborador.nome" />
                  </div>
                  <div v-else class="avatar-initials">
                    {{ getInitials(saida.colaborador?.nome) }}
                  </div>
                  <div>
                    <div class="nome">{{ saida.colaborador?.nome }}</div>
                    <div class="departamento">{{ saida.colaborador?.departamento }}</div>
                  </div>
                </div>
              </div>

              <div class="info-row">
                <span class="label">📍 Destino:</span>
                <span class="value">{{ saida.destino }}</span>
              </div>

              <div class="info-row">
                <span class="label">🕐 Saída:</span>
                <span class="value">{{ formatDataHora(saida.data_saida) }}</span>
              </div>

              <div class="info-row">
                <span class="label">📏 KM Saída:</span>
                <span class="value">{{ formatNumber(saida.km_saida) }} km</span>
              </div>

              <div class="info-row">
                <span class="label">⛽ Combustível:</span>
                <span class="value">{{ saida.combustivel_saida || '-' }}</span>
              </div>

              <div class="info-row tempo-uso">
                <span class="label">⏱️ Tempo em Uso:</span>
                <span class="value-destaque">{{ calcularTempoUso(saida.data_saida) }}</span>
              </div>

              <div v-if="saida.observacao_saida" class="observacao">
                💬 {{ saida.observacao_saida }}
              </div>
            </div>

            <div class="card-actions">
              <button @click="registrarEntrada(saida)" class="btn-action entrada">
                ⬅️ Registrar Entrada
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ABA: VEÍCULOS DISPONÍVEIS -->
      <div v-else-if="abaAtiva === 'disponiveis'" class="content-section">
        <div v-if="veiculosDisponiveisList.length === 0" class="empty">
          <div class="empty-icon">🚗</div>
          <p>Nenhum veículo disponível</p>
        </div>

        <div v-else class="veiculos-grid">
          <div v-for="veiculo in veiculosDisponiveisList" :key="veiculo.id" class="veiculo-card disponivel">
            <div class="card-status disponivel">✅ DISPONÍVEL</div>
            
            <div class="card-header">
              <div class="veiculo-info">
                <div class="placa">{{ veiculo.placa }}</div>
                <div class="modelo">{{ veiculo.marca }} {{ veiculo.modelo }}</div>
                <span class="badge-tipo">{{ veiculo.tipo }}</span>
              </div>
            </div>

            <div class="card-body">
              <div class="info-row">
                <span class="label">🎨 Cor:</span>
                <span class="value">{{ veiculo.cor }}</span>
              </div>

              <div class="info-row">
                <span class="label">📅 Ano:</span>
                <span class="value">{{ veiculo.ano }}</span>
              </div>

              <div class="info-row">
                <span class="label">📏 KM Atual:</span>
                <span class="value">{{ formatNumber(veiculo.km_atual) }} km</span>
              </div>

              <div class="info-row">
                <span class="label">👤 Responsável:</span>
                <span class="value">{{ veiculo.responsavel?.nome || '-' }}</span>
              </div>

              <div class="info-row">
                <span class="label">🏢 Locadora:</span>
                <span class="value">{{ veiculo.locadora || '-' }}</span>
              </div>

              <div v-if="veiculo.observacao" class="observacao">
                💬 {{ veiculo.observacao }}
              </div>
            </div>

            <div class="card-actions">
              <button @click="abrirModalSaida(veiculo)" class="btn-action saida">
                ➡️ Registrar Saída
              </button>
              <button @click="verDetalhes(veiculo)" class="btn-action detalhes">
                📋 Detalhes
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ABA: HISTÓRICO -->
      <div v-else-if="abaAtiva === 'historico'" class="content-section">
        <div class="historico-table">
          <table>
            <thead>
              <tr>
                <th>Placa</th>
                <th>Colaborador</th>
                <th>Destino</th>
                <th>Saída</th>
                <th>Entrada</th>
                <th>KM Rodados</th>
                <th>Tempo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="saida in historicoFiltrado" :key="saida.id">
                <td>{{ saida.veiculo?.placa }}</td>
                <td>{{ saida.colaborador?.nome }}</td>
                <td>{{ saida.destino }}</td>
                <td>{{ formatDataHora(saida.data_saida) }}</td>
                <td>{{ formatDataHora(saida.data_entrada) }}</td>
                <td>{{ saida.km_rodados ? formatNumber(saida.km_rodados) + ' km' : '-' }}</td>
                <td>{{ formatTempo(saida.tempo_uso) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ABA: FROTA COMPLETA -->
      <div v-else-if="abaAtiva === 'frota'" class="content-section">
        <div class="frota-grid">
          <div v-for="veiculo in frotaFiltrada" :key="veiculo.id" class="frota-card">
            <div :class="['status-badge', veiculo.status]">
              {{ getStatusLabel(veiculo.status) }}
            </div>

            <div class="frota-header">
              <div class="placa-grande">{{ veiculo.placa }}</div>
              <div class="modelo-grande">{{ veiculo.marca }} {{ veiculo.modelo }}</div>
            </div>

            <div class="frota-body">
              <div class="info-grid">
                <div class="info-item">
                  <span class="label">Tipo</span>
                  <span class="value">{{ veiculo.tipo }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Ano</span>
                  <span class="value">{{ veiculo.ano }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Cor</span>
                  <span class="value">{{ veiculo.cor }}</span>
                </div>
                <div class="info-item">
                  <span class="label">KM Atual</span>
                  <span class="value">{{ formatNumber(veiculo.km_atual) }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Responsável</span>
                  <span class="value">{{ veiculo.responsavel?.nome || '-' }}</span>
                </div>
                <div class="info-item">
                  <span class="label">Locadora</span>
                  <span class="value">{{ veiculo.locadora || '-' }}</span>
                </div>
              </div>
            </div>

            <div class="frota-actions">
              <button @click="verDetalhes(veiculo)" class="btn-small">
                Ver Histórico
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <ModalSaidaVeiculoSearch
        v-if="showModalSaida"
        @close="showModalSaida = false"
        @saved="handleSaidaRegistrada"
        />
      <!-- Modal Registrar Saída -->
      <ModalSaidaVeiculo
        v-if="showModalSaida"
        :veiculo="veiculoSelecionado"
        @close="showModalSaida = false"
        @saved="handleSaidaRegistrada"
      />

      <!-- Modal Registrar Entrada -->
      <ModalEntradaVeiculo
        v-if="showModalEntrada"
        :saida="saidaSelecionada"
        @close="showModalEntrada = false"
        @saved="handleEntradaRegistrada"
      />
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'    
import AppLayout from '@/components/layout/AppLayout.vue'
import ModalSaidaVeiculo from '@/components/modals/ModalSaidaVeiculo.vue'
import ModalSaidaVeiculoSearch from '@/components/modals/ModalSaidaVeiculoSearch.vue'

import ModalEntradaVeiculo from '@/components/modals/ModalEntradaVeiculo.vue'
import ModalCadastroVeiculo from '@/components/modals/ModalCadastroVeiculo.vue'

import { useToast } from 'vue-toastification'
import ModalSaidaVeiculoSearch from '@/components/modals/ModalSaidaVeiculoSearch.vue'

const toast = useToast()

const loading = ref(true)
const abaAtiva = ref('em-uso')
const searchTerm = ref('')
const filtroTipo = ref('')

const veiculos = ref([])
const saidas = ref([])

const showModalSaida = ref(false)
const showModalEntrada = ref(false)
const showModalRelatorio = ref(false)

const veiculoSelecionado = ref(null)
const saidaSelecionada = ref(null)

// COMPUTED
const veiculosDisponiveis = computed(() => {
  return veiculos.value.filter(v => v.status === 'disponivel').length
})

const veiculosEmUso = computed(() => {
  return veiculos.value.filter(v => v.status === 'em_uso').length
})

const veiculosManutencao = computed(() => {
  return veiculos.value.filter(v => v.status === 'manutencao').length
})

const veiculosTotal = computed(() => {
  return veiculos.value.length
})

const saidasEmUso = computed(() => {
  return saidas.value.filter(s => s.status === 'em_uso')
})

const veiculosDisponiveisList = computed(() => {
  let result = veiculos.value.filter(v => v.status === 'disponivel')
  
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.placa?.toLowerCase().includes(term) ||
      v.modelo?.toLowerCase().includes(term) ||
      v.marca?.toLowerCase().includes(term)
    )
  }
  
  if (filtroTipo.value) {
    result = result.filter(v => v.tipo === filtroTipo.value)
  }
  
  return result
})

const historicoFiltrado = computed(() => {
  return saidas.value.filter(s => s.status === 'finalizado').slice(0, 50)
})

const frotaFiltrada = computed(() => {
  let result = [...veiculos.value]
  
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(v =>
      v.placa?.toLowerCase().includes(term) ||
      v.modelo?.toLowerCase().includes(term) ||
      v.marca?.toLowerCase().includes(term)
    )
  }
  
  if (filtroTipo.value) {
    result = result.filter(v => v.tipo === filtroTipo.value)
  }
  
  return result
})

// MÉTODOS
const loadVeiculos = async () => {
  try {
    const { data, error } = await supabase
      .from('veiculos_empresa')
      .select('*, responsavel:colaboradores(nome, departamento)')
      .eq('ativo', true)
      .order('placa')

    if (error) throw error
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
    toast.error('Erro ao carregar veículos')
  }
}

const loadSaidas = async () => {
  try {
    const { data, error } = await supabase
      .from('veiculos_saidas')
      .select(`
        *,
        veiculo:veiculos_empresa(*),
        colaborador:colaboradores(nome, departamento, foto_url)
      `)
      .order('data_saida', { ascending: false })
      .limit(100)

    if (error) throw error
    saidas.value = data || []
  } catch (error) {
    console.error('Erro ao carregar saídas:', error)
    toast.error('Erro ao carregar saídas')
  }
}

const loadData = async () => {
  loading.value = true
  await Promise.all([loadVeiculos(), loadSaidas()])
  loading.value = false
}

const abrirModalSaida = (veiculo = null) => {
  veiculoSelecionado.value = veiculo
  showModalSaida.value = true
}

const registrarEntrada = (saida) => {
  saidaSelecionada.value = saida
  showModalEntrada.value = true
}

const handleSaidaRegistrada = () => {
  loadData()
  showModalSaida.value = false
  veiculoSelecionado.value = null
  toast.success('✅ Saída registrada com sucesso!')
}

const handleEntradaRegistrada = () => {
  loadData()
  showModalEntrada.value = false
  saidaSelecionada.value = null
  toast.success('✅ Entrada registrada com sucesso!')
}

const verDetalhes = (veiculo) => {
  // TODO: Abrir modal com detalhes do veículo
  console.log('Ver detalhes:', veiculo)
}

// HELPERS
const getInitials = (nome) => {
  if (!nome) return '?'
  const parts = nome.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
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

const calcularTempoUso = (dataSaida) => {
  if (!dataSaida) return '-'
  const saida = new Date(dataSaida)
  const agora = new Date()
  const diffMs = agora - saida
  const diffMins = Math.floor(diffMs / 60000)
  const horas = Math.floor(diffMins / 60)
  const minutos = diffMins % 60
  
  if (horas > 24) {
    const dias = Math.floor(horas / 24)
    const horasRestantes = horas % 24
    return `${dias}d ${horasRestantes}h`
  }
  
  return horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`
}

const formatTempo = (intervalo) => {
  if (!intervalo) return '-'
  // Formato: "1 day 02:30:00" ou "02:30:00"
  const match = intervalo.match(/(\d+)\s+day[s]?\s+(\d+):(\d+):(\d+)|(\d+):(\d+):(\d+)/)
  if (!match) return intervalo
  
  if (match[1]) {
    // Com dias
    const dias = match[1]
    const horas = match[2]
    return `${dias}d ${horas}h`
  } else {
    // Sem dias
    const horas = match[5]
    const minutos = match[6]
    return `${horas}h ${minutos}min`
  }
}

const getStatusLabel = (status) => {
  const labels = {
    'disponivel': '✅ Disponível',
    'em_uso': '🚗 Em Uso',
    'manutencao': '🔧 Manutenção',
    'inativo': '❌ Inativo'
  }
  return labels[status] || status
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.veiculos-view {
  max-width: 1600px;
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

.header-buttons {
  display: flex;
  gap: 12px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.stat-card.disponivel { border-left: 4px solid #27ae60; }
.stat-card.em-uso { border-left: 4px solid #f39c12; }
.stat-card.manutencao { border-left: 4px solid #e74c3c; }
.stat-card.total { border-left: 4px solid #3498db; }

.stat-icon {
  font-size: 48px;
}

.stat-content h3 {
  font-size: 36px;
  margin: 0 0 4px 0;
  color: #2c3e50;
  font-weight: 700;
}

.stat-content p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.controls {
  background: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.tab {
  padding: 12px 24px;
  background: #ecf0f1;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  color: #2c3e50;
  transition: all 0.2s;
}

.tab:hover {
  background: #d5dbdb;
}

.tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.filters {
  display: flex;
  gap: 12px;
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
  border-color: #667eea;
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
  border-color: #667eea;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #ecf0f1;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.content-section {
  min-height: 400px;
}

.veiculos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 24px;
}

.veiculo-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
  position: relative;
}

.veiculo-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.card-status {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  z-index: 1;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.card-status.em-uso {
  background: #f39c12;
  color: white;
}

.card-status.disponivel {
  background: #27ae60;
  color: white;
}

.card-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px;
  color: white;
}

.veiculo-info .placa {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
}

.veiculo-info .modelo {
  font-size: 16px;
  margin-bottom: 12px;
  opacity: 0.95;
}

.badge-tipo {
  display: inline-block;
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.card-body {
  padding: 20px;
}

.info-section {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ecf0f1;
}

.info-section h4 {
  font-size: 13px;
  color: #7f8c8d;
  margin: 0 0 12px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.colaborador-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  overflow: hidden;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-initials {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
}

.colaborador-info .nome {
  font-weight: 600;
  color: #2c3e50;
  font-size: 15px;
}

.colaborador-info .departamento {
  font-size: 13px;
  color: #7f8c8d;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
}

.info-row:last-of-type {
  border-bottom: none;
}

.info-row.tempo-uso {
  background: #fff3cd;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  border-bottom: none;
}

.label {
  color: #7f8c8d;
  font-weight: 500;
}

.value {
  color: #2c3e50;
  font-weight: 500;
}

.value-destaque {
  color: #f39c12;
  font-weight: 700;
  font-size: 16px;
}

.observacao {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  font-size: 13px;
  color: #2c3e50;
  border-left: 4px solid #667eea;
}

.card-actions {
  padding: 16px;
  border-top: 1px solid #ecf0f1;
  display: flex;
  gap: 12px;
}

.btn-action {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-action.entrada {
  background: #27ae60;
  color: white;
}

.btn-action.entrada:hover {
  background: #229954;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3);
}

.btn-action.saida {
  background: #f39c12;
  color: white;
}

.btn-action.saida:hover {
  background: #e67e22;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(243, 156, 18, 0.3);
}

.btn-action.detalhes {
  background: #3498db;
  color: white;
}

.btn-action.detalhes:hover {
  background: #2980b9;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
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

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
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

.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

/* Tabela Histórico */
.historico-table {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.historico-table table {
  width: 100%;
  border-collapse: collapse;
}

.historico-table th {
  background: #f8f9fa;
  padding: 16px;
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  border-bottom: 2px solid #ecf0f1;
}

.historico-table td {
  padding: 16px;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
  color: #2c3e50;
}

.historico-table tbody tr:hover {
  background: #f8f9fa;
}

/* Frota Grid */
.frota-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.frota-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: relative;
}

.status-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.disponivel {
  background: #d4edda;
  color: #155724;
}

.status-badge.em_uso {
  background: #fff3cd;
  color: #856404;
}

.status-badge.manutencao {
  background: #f8d7da;
  color: #721c24;
}

.frota-header {
  margin-bottom: 20px;
}

.placa-grande {
  font-size: 24px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 4px;
}

.modelo-grande {
  font-size: 16px;
  color: #7f8c8d;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item .label {
  font-size: 12px;
  color: #7f8c8d;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-item .value {
  font-size: 14px;
  color: #2c3e50;
  font-weight: 500;
}

.frota-actions {
  border-top: 1px solid #ecf0f1;
  padding-top: 16px;
}

.btn-small {
  width: 100%;
  padding: 10px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-small:hover {
  background: #5568d3;
}

@media (max-width: 768px) {
  .veiculos-view {
    padding: 16px;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .header-buttons {
    flex-direction: column;
  }

  .stats {
    grid-template-columns: 1fr;
  }

  .veiculos-grid {
    grid-template-columns: 1fr;
  }

  .frota-grid {
    grid-template-columns: 1fr;
  }

  .historico-table {
    overflow-x: auto;
  }
}
</style>