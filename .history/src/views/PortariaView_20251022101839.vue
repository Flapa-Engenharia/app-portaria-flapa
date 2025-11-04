<template>
  <AppLayout>
    <div class="portaria-view">
      <div class="header">
        <h1>Controle de Portaria</h1>
        <button @click="showModalEntrada = true" class="btn-primary">
          ↓ Registrar Entrada
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card">
          <span class="stat-value">{{ pessoasPresentes }}</span>
          <span class="stat-label">Pessoas Presentes</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">{{ totalRegistrosHoje }}</span>
          <span class="stat-label">Registros Hoje</span>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          :class="['tab', { active: abaAtiva === 'presentes' }]"
          @click="abaAtiva = 'presentes'"
        >
          Presentes ({{ registrosAbertos.length }})
        </button>
        <button
          :class="['tab', { active: abaAtiva === 'todos' }]"
          @click="abaAtiva = 'todos'"
        >
          Todos de Hoje
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando...</div>

      <!-- Lista de Registros -->
      <div v-else class="registros-list">
        <div
          v-for="registro in registrosFiltrados"
          :key="registro.id"
          class="registro-card"
        >
          <div class="registro-header">
            <div class="colaborador-info">
              <div class="avatar">
                {{ getInitials(registro.colaborador?.nome) }}
              </div>
              <div>
                <h3>{{ registro.colaborador?.nome || 'N/A' }}</h3>
                <p>{{ registro.colaborador?.departamento || '-' }}</p>
              </div>
            </div>
            <span :class="['badge-portaria', registro.portaria?.toLowerCase()]">
              {{ registro.portaria }}
            </span>
          </div>

          <div class="registro-body">
            <div class="info-item">
              <span class="label">Entrada:</span>
              <span>{{ formatarDataHora(registro.entrada) }}</span>
            </div>
            <div class="info-item">
              <span class="label">Saída:</span>
              <span v-if="registro.saida">{{ formatarDataHora(registro.saida) }}</span>
              <span v-else class="present-badge">Presente</span>
            </div>
            <div class="info-item">
              <span class="label">Tempo:</span>
              <span>{{ calcularTempoPresenca(registro.entrada, registro.saida) }}</span>
            </div>
            <div v-if="registro.observacao" class="info-item">
              <span class="label">Obs:</span>
              <span>{{ registro.observacao }}</span>
            </div>
          </div>

          <div v-if="!registro.saida" class="registro-actions">
            <button @click="registrarSaidaColaborador(registro.id)" class="btn-saida">
              ↑ Registrar Saída
            </button>
          </div>
        </div>

        <div v-if="registrosFiltrados.length === 0" class="empty">
          Nenhum registro {{ abaAtiva === 'presentes' ? 'presente' : 'hoje' }}
        </div>
      </div>

      <!-- Modal Entrada -->
      <RegistrarEntradaModal
        :is-open="showModalEntrada"
        @close="showModalEntrada = false"
        @registered="handleEntradaRegistrada"
      />
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import RegistrarEntradaModal from '@/components/modals/RegistrarEntradaModal.vue'
import { useRegistrosPortaria } from '@/composables/useRegistrosPortaria'
import { formatarDataHora, calcularTempoPresenca } from '@/utils/helpers'

const {
  registros,
  loading,
  pessoasPresentes,
  totalRegistrosHoje,
  registrosAbertos,
  fetchRegistrosHoje,
  registrarSaida
} = useRegistrosPortaria()

const showModalEntrada = ref(false)
const abaAtiva = ref('presentes')

const registrosFiltrados = computed(() => {
  if (abaAtiva.value === 'presentes') {
    return registrosAbertos.value
  }
  return registros.value
})

const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const registrarSaidaColaborador = async (registroId) => {
  if (!confirm('Confirma o registro de saída?')) return

  const resultado = await registrarSaida(registroId)
  
  if (resultado.success) {
    alert('Saída registrada com sucesso!')
  } else {
    alert('Erro ao registrar saída')
  }
}

const handleEntradaRegistrada = () => {
  fetchRegistrosHoje()
  alert('Entrada registrada com sucesso!')
}

onMounted(() => {
  fetchRegistrosHoje()
})
</script>

<style scoped>
.portaria-view {
  max-width: 1200px;
  margin: 0 auto;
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

.btn-primary {
  padding: 12px 24px;
  background: #2ecc71;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover {
  background: #27ae60;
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

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.tab {
  padding: 12px 24px;
  background: white;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
  transition: all 0.2s;
}

.tab:hover {
  border-color: #667eea;
}

.tab.active {
  background: #667eea;
  border-color: #667eea;
  color: white;
}

.registros-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.registro-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.registro-header {
  background: #f8f9fa;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.colaborador-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #667eea;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 18px;
}

.colaborador-info h3 {
  margin: 0 0 4px 0;
  font-size: 18px;
  color: #2c3e50;
}

.colaborador-info p {
  margin: 0;
  font-size: 14px;
  color: #7f8c8d;
}

.badge-portaria {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.badge-portaria.administrativo {
  background: #e3f2fd;
  color: #1976d2;
}

.badge-portaria.manutenção {
  background: #fff3e0;
  color: #f57c00;
}

.registro-body {
  padding: 20px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.label {
  font-size: 12px;
  color: #7f8c8d;
  font-weight: 500;
}

.present-badge {
  color: #2ecc71;
  font-weight: 600;
}

.registro-actions {
  padding: 16px 20px;
  border-top: 1px solid #ecf0f1;
}

.btn-saida {
  padding: 10px 20px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-saida:hover {
  background: #c0392b;
}

.loading,
.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }

  .registro-body {
    grid-template-columns: 1fr;
  }
}
</style>