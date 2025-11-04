<template>
  <div class="veiculos-page">
    <div class="page-header">
      <h2>Gerenciamento de Veículos</h2>
      <Button 
        label="🚗 Novo Veículo"
        class="p-button-primary"
        @click="abrirDialogNovoVeiculo"
      />
    </div>

    <div class="search-bar">
      <InputText 
        v-model="busca"
        placeholder="Buscar por placa, modelo ou proprietário..."
        class="w-full"
      />
    </div>

    <div class="veiculos-list">
      <Card v-if="veiculos.length === 0" class="empty-card">
        <p>Nenhum veículo encontrado</p>
      </Card>
    </div>

    <!-- Dialog Novo Veículo -->
    <Dialog
      v-model:visible="dialogNovoVeiculo"
      header="Novo Veículo"
      :style="{ width: '650px' }"
      modal
    >
      <div class="dialog-content">
        <!-- Proprietário (Colaborador) -->
        <div class="field field-full">
          <label>Proprietário (Colaborador) *</label>
          <Dropdown 
            v-model="novoVeiculo.colaborador_id" 
            :options="colaboradores"
            optionLabel="nome"
            optionValue="id"
            placeholder="Digite o nome do colaborador"
            filter
            :loading="loadingColaboradores"
            class="w-full"
            showClear
            @change="onColaboradorSelecionado"
          >
            <template #option="{ option }">
              <div class="colaborador-option-with-photo">
                <Avatar 
                  :image="option.foto_url" 
                  :label="!option.foto_url ? getInitials(option.nome) : ''"
                  shape="circle"
                  size="large"
                  style="background: linear-gradient(135deg, #0d9488, #14b8a6); color: white"
                />
                <div class="colaborador-text">
                  <strong>{{ option.nome }}</strong>
                  <small>{{ option.departamento }} - {{ option.funcao }}</small>
                </div>
              </div>
            </template>
          </Dropdown>
        </div>

        <!-- Preview do colaborador selecionado -->
        <div 
          v-if="colaboradorSelecionado" 
          class="colaborador-preview"
        >
          <Avatar 
            :image="colaboradorSelecionado.foto_url" 
            :label="!colaboradorSelecionado.foto_url ? getInitials(colaboradorSelecionado.nome) : ''"
            size="xlarge"
            shape="circle"
            style="background: linear-gradient(135deg, #0d9488, #14b8a6); color: white; font-size: 1.5rem"
          />
          <div class="preview-info">
            <h3>{{ colaboradorSelecionado.nome }}</h3>
            <p>{{ colaboradorSelecionado.funcao }} • {{ colaboradorSelecionado.departamento }}</p>
            <p class="empresa">{{ colaboradorSelecionado.empresa }}</p>
          </div>
        </div>

        <!-- Tipo e Cor -->
        <div class="form-grid-2">
          <div class="field">
            <label>Tipo *</label>
            <Dropdown 
              v-model="novoVeiculo.tipo"
              :options="tiposVeiculo"
              placeholder="Selecione..."
              class="w-full"
            />
          </div>

          <div class="field">
            <label>Cor</label>
            <InputText v-model="novoVeiculo.cor" placeholder="Ex: Azul" class="w-full" />
          </div>
        </div>

        <!-- Modelo -->
        <div class="field">
          <label>Modelo *</label>
          <InputText v-model="novoVeiculo.modelo" placeholder="Ex: Honda Civic 2020" class="w-full" />
        </div>

        <!-- Placa -->
        <div class="field">
          <label>Placa *</label>
          <InputText v-model="novoVeiculo.placa" placeholder="ABC-1234 ou ABC1D23" class="w-full" />
          <small>Formato: ABC-1234 (antigo) ou ABC1D23 (Mercosul)</small>
        </div>
      </div>

      <template #footer>
        <Button label="Cancelar" class="p-button-text" @click="fecharDialogNovoVeiculo" />
        <Button label="Salvar" class="p-button-primary" :loading="salvando" @click="salvarVeiculo" />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { supabase } from '@/composables/useSupabase'

const toast = useToast()

// Estados
const dialogNovoVeiculo = ref(false)
const busca = ref('')
const veiculos = ref([])
const salvando = ref(false)

// Campos e listas
const novoVeiculo = ref({
  colaborador_id: null,
  tipo: '',
  cor: '',
  modelo: '',
  placa: ''
})

const tiposVeiculo = ['Carro', 'Moto', 'Caminhão', 'Van', 'Outro']

// Colaboradores
const colaboradores = ref([])
const loadingColaboradores = ref(false)
const colaboradorSelecionado = ref(null)

const getInitials = (name) => {
  if (!name) return '?'
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// Carregar colaboradores
const carregarColaboradores = async () => {
  loadingColaboradores.value = true
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('id, nome, empresa, departamento, funcao, foto_url')
      .order('nome')

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao buscar colaboradores',
      life: 3000
    })
  } finally {
    loadingColaboradores.value = false
  }
}

const onColaboradorSelecionado = () => {
  colaboradorSelecionado.value = colaboradores.value.find(
    c => c.id === novoVeiculo.value.colaborador_id
  )
}

// Salvar veículo
const salvarVeiculo = async () => {
  if (!novoVeiculo.value.colaborador_id || !novoVeiculo.value.tipo || !novoVeiculo.value.modelo || !novoVeiculo.value.placa) {
    toast.add({
      severity: 'warn',
      summary: 'Atenção',
      detail: 'Preencha todos os campos obrigatórios!',
      life: 3000
    })
    return
  }

  salvando.value = true

  try {
    const { error } = await supabase
      .from('veiculos_colaboradores')
      .insert({
        colaborador_id: novoVeiculo.value.colaborador_id,
        tipo: novoVeiculo.value.tipo,
        modelo: novoVeiculo.value.modelo,
        cor: novoVeiculo.value.cor,
        placa: novoVeiculo.value.placa
      })

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Veículo cadastrado com sucesso!',
      life: 3000
    })

    fecharDialogNovoVeiculo()
    carregarVeiculos()
  } catch (error) {
    console.error('Erro ao salvar veículo:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao salvar veículo',
      life: 3000
    })
  } finally {
    salvando.value = false
  }
}

// Carregar lista de veículos
const carregarVeiculos = async () => {
  try {
    const { data, error } = await supabase
      .from('veiculos_colaboradores')
      .select('*, colaborador:colaboradores(nome)')
      .order('criado_em', { ascending: false })

    if (error) throw error
    veiculos.value = data || []
  } catch (error) {
    console.error('Erro ao carregar veículos:', error)
  }
}

const abrirDialogNovoVeiculo = () => {
  dialogNovoVeiculo.value = true
}

const fecharDialogNovoVeiculo = () => {
  dialogNovoVeiculo.value = false
  colaboradorSelecionado.value = null
  novoVeiculo.value = {
    colaborador_id: null,
    tipo: '',
    cor: '',
    modelo: '',
    placa: ''
  }
}

onMounted(() => {
  carregarColaboradores()
  carregarVeiculos()
})
</script>

<style scoped>
.veiculos-page {
  padding: 2rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.search-bar {
  margin-bottom: 1rem;
}

.empty-card {
  text-align: center;
  padding: 3rem;
  color: #64748b;
}

.field {
  margin-bottom: 1.5rem;
}

.field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  color: #334155;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.colaborador-option-with-photo {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 0;
}

.colaborador-text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1;
}

.colaborador-text strong {
  font-size: 1rem;
}

.colaborador-text small {
  color: #64748b;
  font-size: 0.85rem;
}

.colaborador-preview {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1.5rem;
}

.preview-info h3 {
  margin: 0;
  font-size: 1.25rem;
  color: #1e293b;
}

.preview-info p {
  margin: 0.25rem 0;
  color: #475569;
  font-size: 0.95rem;
}

.preview-info .empresa {
  color: #64748b;
  font-size: 0.85rem;
}
</style>
