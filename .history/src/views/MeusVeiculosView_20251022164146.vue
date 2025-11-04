<template>
  <AppLayout>
    <div class="meus-veiculos-view">
      <div class="header">
        <h1>Meus Veículos</h1>
        <button @click="showModal = true" class="btn-primary">
          + Cadastrar Veículo
        </button>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card">
          <div class="stat-icon">🚗</div>
          <div class="stat-content">
            <h3>{{ veiculos.length }}</h3>
            <p>Veículos Cadastrados</p>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando veículos...</div>

      <!-- Lista de Veículos -->
      <div v-else class="veiculos-grid">
        <div
          v-for="veiculo in veiculos"
          :key="veiculo.id"
          class="veiculo-card"
        >
          <div class="veiculo-header">
            <div class="veiculo-icon">
              {{ getVeiculoIcon(veiculo.tipo) }}
            </div>
            <div class="veiculo-info">
              <h3>{{ veiculo.placa }}</h3>
              <p class="modelo">{{ veiculo.modelo }}</p>
            </div>
            <span v-if="veiculo.tipo" :class="['badge-tipo', veiculo.tipo]">
              {{ veiculo.tipo }}
            </span>
          </div>

          <div class="veiculo-body">
            <div class="info-row">
              <span class="label">Marca:</span>
              <span>{{ veiculo.marca }}</span>
            </div>
            <div class="info-row">
              <span class="label">Modelo:</span>
              <span>{{ veiculo.modelo }}</span>
            </div>
            <div class="info-row">
              <span class="label">Cor:</span>
              <span>{{ veiculo.cor }}</span>
            </div>
            <div v-if="veiculo.tipo" class="info-row">
              <span class="label">Tipo:</span>
              <span>{{ veiculo.tipo }}</span>
            </div>
          </div>

          <div class="veiculo-actions">
            <button @click="editarVeiculo(veiculo)" class="btn-edit">
              ✏️ Editar
            </button>
            <button @click="deletarVeiculo(veiculo.id)" class="btn-delete">
              🗑️ Excluir
            </button>
          </div>
        </div>

        <div v-if="veiculos.length === 0" class="empty">
          <div class="empty-icon">🚗</div>
          <p>Você ainda não tem veículos cadastrados</p>
          <button @click="showModal = true" class="btn-add">
            Cadastrar Primeiro Veículo
          </button>
        </div>
      </div>

      <!-- Modal Cadastro/Edição -->
      <div v-if="showModal" class="modal-overlay" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h2>{{ isEditing ? 'Editar Veículo' : 'Cadastrar Veículo' }}</h2>
            <button @click="closeModal" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarVeiculo" class="modal-form">
            <div class="form-row">
              <div class="form-group">
                <label>Placa *</label>
                <input
                  v-model="formData.placa"
                  type="text"
                  required
                  placeholder="ABC-1234"
                  class="form-input"
                  @input="formatarPlaca"
                />
              </div>

              <div class="form-group">
                <label>Tipo *</label>
                <select v-model="formData.tipo" required class="form-input">
                  <option value="">Selecione</option>
                  <option value="carro">Carro</option>
                  <option value="moto">Moto</option>
                  <option value="caminhao">Caminhão</option>
                  <option value="van">Van</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Marca *</label>
                <input
                  v-model="formData.marca"
                  type="text"
                  required
                  placeholder="Ex: Toyota, Honda, FIAT..."
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Modelo *</label>
                <input
                  v-model="formData.modelo"
                  type="text"
                  required
                  placeholder="Ex: Corolla, CG 160, Hilux..."
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-group">
              <label>Cor *</label>
              <input
                v-model="formData.cor"
                type="text"
                required
                placeholder="Ex: Prata, Preto, Branco..."
                class="form-input"
              />
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModal" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : 'Salvar' }}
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

const { colaboradorId, carregarMeusVeiculos } = useColaboradorLogado()

const veiculos = ref([])
const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const isEditing = ref(false)

const formData = ref({
  id: null,
  placa: '',
  tipo: '',
  marca: '',
  modelo: '',
  cor: ''
})

const getVeiculoIcon = (tipo) => {
  const icons = {
    carro: '🚗',
    moto: '🏍️',
    caminhao: '🚛',
    van: '🚐'
  }
  return icons[tipo] || '🚗'
}

const formatarPlaca = (e) => {
  let valor = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (valor.length > 3) {
    valor = valor.slice(0, 3) + '-' + valor.slice(3, 7)
  }
  formData.value.placa = valor
}

const fetchVeiculos = async () => {
  loading.value = true
  try {
    const data = await carregarMeusVeiculos()
    veiculos.value = data
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
    alert('Erro ao carregar veículos')
  } finally {
    loading.value = false
  }
}

const salvarVeiculo = async () => {
  saving.value = true
  try {
    const dados = {
      colaborador_id: colaboradorId.value,
      placa: formData.value.placa.toUpperCase(),
      tipo: formData.value.tipo,
      marca: formData.value.marca,
      modelo: formData.value.modelo,
      cor: formData.value.cor
    }

    if (isEditing.value) {
      const { error } = await supabase
        .from('veiculos_colaboradores')
        .update(dados)
        .eq('id', formData.value.id)

      if (error) throw error
      alert('Veículo atualizado com sucesso!')
    } else {
      const { error } = await supabase
        .from('veiculos_colaboradores')
        .insert([dados])

      if (error) throw error
      alert('Veículo cadastrado com sucesso!')
    }

    closeModal()
    fetchVeiculos()
  } catch (error) {
    console.error('Erro ao salvar veículo:', error)
    alert('Erro ao salvar veículo: ' + error.message)
  } finally {
    saving.value = false
  }
}

const editarVeiculo = (veiculo) => {
  formData.value = { ...veiculo }
  isEditing.value = true
  showModal.value = true
}

const deletarVeiculo = async (id) => {
  if (!confirm('Deseja realmente excluir este veículo?')) return

  try {
    const { error } = await supabase
      .from('veiculos_colaboradores')
      .delete()
      .eq('id', id)

    if (error) throw error
    alert('Veículo excluído com sucesso!')
    fetchVeiculos()
  } catch (error) {
    console.error('Erro ao deletar veículo:', error)
    alert('Erro ao deletar veículo: ' + error.message)
  }
}

const closeModal = () => {
  showModal.value = false
  isEditing.value = false
  formData.value = {
    id: null,
    placa: '',
    tipo: '',
    marca: '',
    modelo: '',
    cor: ''
  }
}

onMounted(() => {
  fetchVeiculos()
})
</script>

<style scoped>
.meus-veiculos-view {
  max-width: 1400px;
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
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: #5568d3;
  transform: translateY(-2px);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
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
  border-left: 4px solid #667eea;
}

.stat-icon {
  font-size: 48px;
}

.stat-content h3 {
  font-size: 36px;
  margin: 0 0 4px 0;
  color: #2c3e50;
}

.stat-content p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.veiculos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.veiculo-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.veiculo-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.veiculo-header {
  background: #f8f9fa;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.veiculo-icon {
  font-size: 48px;
}

.veiculo-info {
  flex: 1;
}

.veiculo-info h3 {
  margin: 0 0 4px 0;
  font-size: 20px;
  color: #2c3e50;
}

.modelo {
  margin: 0;
  color: #7f8c8d;
  font-size: 14px;
}

.badge-tipo {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: capitalize;
}

.badge-tipo.carro {
  background: #e3f2fd;
  color: #1976d2;
}

.badge-tipo.moto {
  background: #fff3e0;
  color: #f57c00;
}

.badge-tipo.caminhao {
  background: #f3e5f5;
  color: #7b1fa2;
}

.badge-tipo.van {
  background: #e8f5e9;
  color: #388e3c;
}

.veiculo-body {
  padding: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  font-weight: 500;
  color: #7f8c8d;
  font-size: 14px;
}

.veiculo-actions {
  padding: 16px 20px;
  border-top: 1px solid #ecf0f1;
  display: flex;
  gap: 12px;
}

.btn-edit,
.btn-delete {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit {
  background: #e3f2fd;
  color: #1976d2;
}

.btn-edit:hover {
  background: #bbdefb;
}

.btn-delete {
  background: #ffebee;
  color: #c62828;
}

.btn-delete:hover {
  background: #ffcdd2;
}

.empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty p {
  color: #7f8c8d;
  font-size: 16px;
  margin-bottom: 24px;
}

.btn-add {
  padding: 12px 24px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add:hover {
  background: #5568d3;
}

/* Modal */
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
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid #ecf0f1;
  display: flex;
  justify-content: space-between;
  align-items: center;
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
}

.btn-close:hover {
  color: #2c3e50;
}

.modal-form {
  padding: 24px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.form-group label {
  font-weight: 500;
  color: #2c3e50;
  font-size: 14px;
}

.form-input {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 15px;
  transition: border-color 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.modal-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.btn-cancel,
.btn-save {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: #ecf0f1;
  color: #2c3e50;
}

.btn-cancel:hover {
  background: #d5dbdb;
}

.btn-save {
  background: #667eea;
  color: white;
}

.btn-save:hover:not(:disabled) {
  background: #5568d3;
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .veiculos-grid {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
