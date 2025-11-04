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
/* (mantém exatamente o mesmo CSS que já tinha, sem necessidade de alterar nada) */
</style>
