<template>
  <AppLayout>
    <div class="portaria-view">
      <div class="header">
        <h1>Controle de Portaria</h1>
        <button @click="showModalRegistro = true" class="btn-primary">
          ↓ Registrar Entrada
        </button>
      </div>

      <div class="stats">
        <div class="stat-card presentes">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ pessoasPresentes }}</h3>
            <p>Pessoas Presentes</p>
          </div>
        </div>
        <div class="stat-card registros">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ totalRegistrosHoje }}</h3>
            <p>Registros Hoje</p>
          </div>
        </div>
      </div>

      <div class="controls">
        <div class="tabs">
          <button :class="['tab', { active: abaAtiva === 'presentes' }]" @click="abaAtiva = 'presentes'">
            🟢 Presentes ({{ registrosAbertos.length }})
          </button>
          <button :class="['tab', { active: abaAtiva === 'hoje' }]" @click="abaAtiva = 'hoje'">
            📅 Hoje ({{ registros.length }})
          </button>
          <button :class="['tab', { active: abaAtiva === 'todos' }]" @click="abaAtiva = 'todos'; carregarTodos()">
            📋 Todos
          </button>
        </div>

        <div class="filters">
          <input v-model="searchQuery" type="text" placeholder="Buscar colaborador..." class="search-input" />
          <select v-model="filterPortaria" class="filter-select">
            <option value="">Todas as portarias</option>
            <option value="Administrativo">Administrativo</option>
            <option value="Manutenção">Manutenção</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="loading">Carregando registros...</div>

      <div v-else class="table-container">
        <table class="registros-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Colaborador</th>
              <th>Veículo</th>
              <th>Portaria</th>
              <th>Entrada</th>
              <th>Almoço</th>
              <th>Saída</th>
              <th>Tempo</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in registrosFiltrados" :key="registro.id">
              <td>
                <span :class="['status-badge', registro.saida ? 'saiu' : 'presente']">
                  {{ registro.saida ? '🔴 Saiu' : '🟢 Presente' }}
                </span>
              </td>

              <td>
                <div class="colaborador-cell">
                  <div class="avatar-large">
                    <template v-if="registro.colaborador?.foto_url">
                      <img :src="registro.colaborador.foto_url" alt="Foto do colaborador" class="avatar-img" />
                    </template>
                    <template v-else>
                      {{ getInitials(registro.colaborador?.nome) }}
                    </template>
                  </div>
                  <div class="colaborador-info">
                    <strong>{{ registro.colaborador?.nome || 'N/A' }}</strong>
                    <small>{{ registro.colaborador?.departamento || '-' }}</small>
                  </div>
                </div>
              </td>

              <td>
                <div v-if="registro.veiculo" class="veiculo-cell">
                  {{ getVeiculoIcon(registro.veiculo?.tipo) }}
                  <span>{{ registro.veiculo?.placa || '-' }}</span>
                </div>
                <span v-else class="text-muted">-</span>
              </td>

              <td>
                <span :class="['badge-portaria', registro.portaria?.toLowerCase()]">
                  {{ registro.portaria || '-' }}
                </span>
              </td>

              <td>
                <div class="datetime-cell">
                  <strong>{{ formatDate(registro.entrada) }}</strong>
                  <small>{{ formatTime(registro.entrada) }}</small>
                </div>
              </td>

              <td>
                <div v-if="registro.saida_almoco" class="datetime-cell">
                  <small>↑ Saída: {{ formatTime(registro.saida_almoco) }}</small><br />
                  <small v-if="registro.retorno_almoco">↓ Retorno: {{ formatTime(registro.retorno_almoco) }}</small>
                  <small v-else class="text-muted">Aguardando retorno...</small>
                </div>
                <span v-else class="text-muted">—</span>
              </td>

              <td>
                <div v-if="registro.saida" class="datetime-cell">
                  <strong>{{ formatDate(registro.saida) }}</strong>
                  <small>{{ formatTime(registro.saida) }}</small>
                </div>
                <span v-else class="text-present">Presente</span>
              </td>

              <td>
                <strong>{{ calcularTempo(registro.entrada, registro.saida) }}</strong>
              </td>

              <td>
                <div class="action-buttons">
                  <button v-if="!registro.saida_almoco && !registro.saida" @click="registrarSaidaAlmoco(registro.id)" class="btn-action almoco">🍽️ Saída Almoço</button>
                  <button v-if="registro.saida_almoco && !registro.retorno_almoco && !registro.saida" @click="registrarRetornoAlmoco(registro.id)" class="btn-action retorno">🔙 Retorno</button>
                  <button v-if="!registro.saida" @click="registrarSaidaFinal(registro.id)" class="btn-action saida-final">⬆️ Saída Final</button>
                  <button @click="verDetalhes(registro)" class="btn-action detalhes">👁️ Detalhes</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="showModalDetalhes" class="modal-overlay" @click="showModalDetalhes = false">
        <div class="modal-content modal-detalhes" @click.stop>
          <div class="modal-header">
            <h2>Detalhes do Registro</h2>
            <button @click="showModalDetalhes = false" class="btn-close">×</button>
          </div>
          <div class="detalhes-content">
            <div class="detalhe-row"><span class="label">Colaborador:</span><span class="value">{{ registroDetalhes?.colaborador?.nome }}</span></div>
            <div class="detalhe-row"><span class="label">Departamento:</span><span class="value">{{ registroDetalhes?.colaborador?.departamento || '-' }}</span></div>
            <div class="detalhe-row"><span class="label">Veículo:</span><span class="value">{{ registroDetalhes?.veiculo?.placa || 'Sem veículo' }}</span></div>
            <div class="detalhe-row"><span class="label">Portaria:</span><span class="value">{{ registroDetalhes?.portaria }}</span></div>
            <div class="detalhe-row"><span class="label">Entrada:</span><span class="value">{{ formatDateTime(registroDetalhes?.entrada) }}</span></div>
            <div class="detalhe-row"><span class="label">Saída Almoço:</span><span class="value">{{ registroDetalhes?.saida_almoco ? formatDateTime(registroDetalhes.saida_almoco) : '—' }}</span></div>
            <div class="detalhe-row"><span class="label">Retorno Almoço:</span><span class="value">{{ registroDetalhes?.retorno_almoco ? formatDateTime(registroDetalhes.retorno_almoco) : '—' }}</span></div>
            <div class="detalhe-row"><span class="label">Saída Final:</span><span class="value">{{ registroDetalhes?.saida ? formatDateTime(registroDetalhes.saida) : 'Presente' }}</span></div>
            <div class="detalhe-row"><span class="label">Tempo Total:</span><span class="value">{{ calcularTempo(registroDetalhes?.entrada, registroDetalhes?.saida) }}</span></div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'
import { useToast } from 'vue-toastification'
const toast = useToast()

const registros = ref([])
const loading = ref(false)
const abaAtiva = ref('presentes')
const searchQuery = ref('')
const filterPortaria = ref('')
const showModalDetalhes = ref(false)
const registroDetalhes = ref(null)

const pessoasPresentes = computed(() => registros.value.filter(r => !r.saida).length)
const totalRegistrosHoje = computed(() => registros.value.length)
const registrosAbertos = computed(() => registros.value.filter(r => !r.saida))

const registrosFiltrados = computed(() => {
  let f = registros.value
  if (abaAtiva.value === 'presentes') f = f.filter(r => !r.saida)
  if (searchQuery.value) f = f.filter(r => r.colaborador?.nome?.toLowerCase().includes(searchQuery.value.toLowerCase()))
  if (filterPortaria.value) f = f.filter(r => r.portaria === filterPortaria.value)
  return f
})

const getInitials = n => n ? n.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase() : '?'
const getVeiculoIcon = tipo => ({ carro: '🚗', moto: '🏍️', caminhao: '🚛', van: '🚐' }[tipo] || '🚗')
const formatDate = d => new Date(d).toLocaleDateString('pt-BR')
const formatTime = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const formatDateTime = d => `${formatDate(d)} ${formatTime(d)}`
const calcularTempo = (e, s) => {
  if (!e) return '-'
  const diff = (new Date(s || Date.now()) - new Date(e)) / 60000
  const h = Math.floor(diff / 60), m = Math.floor(diff % 60)
  return h ? `${h}h ${m}m` : `${m}min`
}
const getLocalISOString = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19)

const fetchRegistros = async () => {
  loading.value = true
  const { data } = await supabase.from('registros_portaria').select('*, colaborador:colaboradores(*), veiculo:veiculos_colaboradores(*)').order('entrada', { ascending: false })
  registros.value = data || []
  loading.value = false
}

const registrarSaidaAlmoco = async id => {
  if (!confirm('Confirmar saída para almoço?')) return
  await supabase.from('registros_portaria').update({ saida_almoco: getLocalISOString() }).eq('id', id)
  toast.success('Saída para almoço registrada!')
  fetchRegistros()
}

const registrarRetornoAlmoco = async id => {
  if (!confirm('Confirmar retorno do almoço?')) return
  await supabase.from('registros_portaria').update({ retorno_almoco: getLocalISOString() }).eq('id', id)
  toast.success('Retorno do almoço registrado!')
  fetchRegistros()
}

const registrarSaidaFinal = async id => {
  if (!confirm('Confirmar saída final?')) return
  await supabase.from('registros_portaria').update({ saida: getLocalISOString() }).eq('id', id)
  toast.success('Saída final registrada!')
  fetchRegistros()
}

const verDetalhes = r => {
  registroDetalhes.value = r
  showModalDetalhes.value = true
}

onMounted(fetchRegistros)
</script>

<style scoped>
/* === SEU CSS COMPLETO === */
.portaria-view { max-width: 1600px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
.header h1 { font-size: 28px; color: #2c3e50; margin: 0; }
.btn-primary { padding: 12px 24px; background: #2ecc71; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.btn-primary:hover { background: #27ae60; transform: translateY(-2px); }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 24px; margin-bottom: 32px; }
.stat-card { background: white; padding: 24px; border-radius: 12px; display: flex; align-items: center; gap: 20px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.stat-card.presentes { border-left: 4px solid #2ecc71; }
.stat-card.registros { border-left: 4px solid #3498db; }
.stat-icon { font-size: 48px; }
.stat-content h3 { font-size: 36px; margin: 0 0 4px 0; color: #2c3e50; }
.stat-content p { font-size: 14px; color: #7f8c8d; margin: 0; }
.controls { background: white; padding: 20px; border-radius: 12px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.tabs { display: flex; gap: 12px; margin-bottom: 20px; }
.tab { padding: 12px 24px; background: #ecf0f1; border: none; border-radius: 8px; cursor: pointer; font-size: 15px; font-weight: 500; color: #2c3e50; transition: all 0.2s; }
.tab:hover { background: #d5dbdb; }
.tab.active { background: #667eea; color: white; }
.filters { display: flex; gap: 12px; }
.search-input, .filter-select { flex: 1; padding: 12px 16px; border: 2px solid #ecf0f1; border-radius: 8px; font-size: 15px; }
.search-input:focus, .filter-select:focus { outline: none; border-color: #667eea; }
.loading { text-align: center; padding: 60px 20px; background: white; border-radius: 12px; color: #7f8c8d; }
.table-container { background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.registros-table { width: 100%; border-collapse: collapse; }
.registros-table thead { background: #f8f9fa; }
.registros-table th { padding: 16px; text-align: left; font-weight: 600; color: #2c3e50; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
.registros-table tbody tr { border-bottom: 1px solid #ecf0f1; transition: background 0.2s; }
.registros-table tbody tr:hover { background: #f8f9fa; }
.registros-table td { padding: 16px; }
.status-badge { padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.status-badge.presente { background: #d4edda; color: #155724; }
.status-badge.saiu { background: #f8d7da; color: #721c24; }
.colaborador-cell { display: flex; align-items: center; gap: 12px; }
.avatar-large { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(
