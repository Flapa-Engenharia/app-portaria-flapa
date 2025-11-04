<template>
  <AppLayout>
    <div class="meu-perfil-view">
      <div class="header">
        <h1>Meu Perfil</h1>
      </div>

      <div v-if="loading" class="loading">Carregando dados...</div>

      <div v-else class="perfil-container">
        <!-- Card Principal -->
        <div class="perfil-card">
          <div class="perfil-header">
            <div class="avatar-large">
              <template v-if="colaborador?.foto_url">
                <img
                  :src="colaborador.foto_url"
                  alt="Foto do colaborador"
                  class="avatar-img"
                />
              </template>
              <template v-else>
                {{ getInitials() }}
              </template>
            </div>

            <div class="perfil-info">
              <h2>{{ colaborador?.nome }}</h2>
              <p class="cargo">{{ colaborador?.funcao || 'Colaborador' }}</p>
              <span class="badge-tipo">
                {{ colaborador?.tipo_vinculo || 'CLT' }}
              </span>
            </div>
          </div>

          <div class="perfil-body">
            <div class="info-section">
              <h3>Informações Pessoais</h3>

              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Matrícula</span>
                  <span class="info-value">{{ colaborador?.matricula || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Departamento</span>
                  <span class="info-value">{{ colaborador?.departamento || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Empresa</span>
                  <span class="info-value">{{ colaborador?.empresa || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Filial</span>
                  <span class="info-value">{{ colaborador?.filial || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Escritório</span>
                  <span class="info-value">{{ colaborador?.escritorio || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Ramal</span>
                  <span class="info-value">{{ colaborador?.ramal || '-' }}</span>
                </div>

                <div class="info-item">
                  <span class="info-label">Situação</span>
                  <span
                    :class="['status-badge', colaborador?.situacao?.toLowerCase()]"
                  >
                    {{ colaborador?.situacao || 'Ativo' }}
                  </span>
                </div>

                <div class="info-item">
                  <span class="info-label">Cadastrado em</span>
                  <span class="info-value">{{ formatDate(colaborador?.criado_em) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="perfil-actions">
            <button @click="showModalEdit = true" class="btn-primary">
              ✏️ Editar Informações
            </button>
          </div>
        </div>

        <!-- Card Estatísticas -->
        <div class="stats-card">
          <h3>Minhas Estatísticas</h3>

          <div class="stat-item">
            <div class="stat-icon">📦</div>
            <div class="stat-content">
              <strong>{{ stats.entregas }}</strong>
              <span>Entregas Registradas</span>
            </div>
          </div>

          <div class="stat-item">
            <div class="stat-icon">👥</div>
            <div class="stat-content">
              <strong>{{ stats.visitantes }}</strong>
              <span>Visitantes Agendados</span>
            </div>
          </div>

          <div class="stat-item">
            <div class="stat-icon">🚗</div>
            <div class="stat-content">
              <strong>{{ stats.veiculos }}</strong>
              <span>Veículos Cadastrados</span>
            </div>
          </div>

          <div class="stat-item">
            <div class="stat-icon">🚪</div>
            <div class="stat-content">
              <strong>{{ stats.registros }}</strong>
              <span>Registros de Portaria</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Editar -->
      <div v-if="showModalEdit" class="modal-overlay" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h2>Editar Informações</h2>
            <button @click="closeModal" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarPerfil" class="modal-form">
            <div class="info-box">
              <p>
                ℹ️ Você pode atualizar algumas informações de contato.
                Para alterações em dados cadastrais, contate o RH.
              </p>
            </div>

            <div class="form-group">
              <label>Nome Completo</label>
              <input
                v-model="formData.nome"
                type="text"
                disabled
                class="form-input disabled"
              />
              <small>Entre em contato com RH para alterar</small>
            </div>

            <div class="form-group">
              <label>Ramal</label>
              <input
                v-model="formData.ramal"
                type="text"
                placeholder="Ex: 1234"
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label>Escritório</label>
              <input
                v-model="formData.escritorio"
                type="text"
                placeholder="Ex: Sala 201"
                class="form-input"
              />
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModal" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : 'Salvar Alterações' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { supabase } from '@/config/supabase'
import { useColaboradorLogado } from '@/composables/useColaboradorLogado'

const {
  colaboradorId,
  colaborador,
  carregarColaborador,
  carregarMinhasEntregas,
  carregarMeusVisitantes,
  carregarMeusVeiculos,
  carregarMeusRegistros
} = useColaboradorLogado()

const loading = ref(false)
const saving = ref(false)
const showModalEdit = ref(false)

const stats = ref({
  entregas: 0,
  visitantes: 0,
  veiculos: 0,
  registros: 0
})

const formData = ref({
  nome: '',
  ramal: '',
  escritorio: ''
})

const getInitials = () => {
  if (!colaborador.value?.nome) return '?'
  const names = colaborador.value.nome.split(' ')
  if (names.length === 1) return names[0].charAt(0).toUpperCase()
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const fetchPerfil = async () => {
  loading.value = true
  try {
    await carregarColaborador()

    if (colaborador.value) {
      formData.value = {
        nome: colaborador.value.nome || '',
        ramal: colaborador.value.ramal || '',
        escritorio: colaborador.value.escritorio || ''
      }
    }
  } catch (error) {
    console.error('Erro ao carregar perfil:', error)
    alert('Erro ao carregar perfil')
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const [entregas, visitantes, veiculos, registros] = await Promise.all([
      carregarMinhasEntregas(),
      carregarMeusVisitantes(),
      carregarMeusVeiculos(),
      carregarMeusRegistros(999)
    ])

    stats.value = {
      entregas: entregas.length,
      visitantes: visitantes.length,
      veiculos: veiculos.length,
      registros: registros.length
    }
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const salvarPerfil = async () => {
  saving.value = true
  try {
    const { error } = await supabase
      .from('colaboradores')
      .update({
        ramal: formData.value.ramal || null,
        escritorio: formData.value.escritorio || null,
        atualizado_em: new Date().toISOString()
      })
      .eq('id', colaboradorId.value)

    if (error) throw error

    alert('Perfil atualizado com sucesso!')
    closeModal()
    fetchPerfil()
  } catch (error) {
    console.error('Erro ao salvar perfil:', error)
    alert('Erro ao salvar perfil: ' + error.message)
  } finally {
    saving.value = false
  }
}

const closeModal = () => {
  showModalEdit.value = false
}

onMounted(() => {
  fetchPerfil()
  fetchStats()
})
</script>

<style scoped>
.meu-perfil-view {
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  margin-bottom: 32px;
}

.header h1 {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.perfil-container {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
}

.perfil-card,
.stats-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.perfil-header {
  padding: 32px;
  display: flex;
  align-items: center;
  gap: 24px;
  border-bottom: 1px solid #ecf0f1;
}

/* Avatar com foto ou iniciais */
.avatar-large {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.perfil-info h2 {
  font-size: 24px;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.cargo {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0 0 12px 0;
}

.badge-tipo {
  display: inline-block;
  padding: 6px 12px;
  background: #e3f2fd;
  color: #1976d2;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

/* (restante do CSS igual ao seu modelo original) */
</style>
